// T2.7 Check that direct access is closed (AC12.1, AC12.2).
//
// Calls the 5 tables and the 2 functions through the Supabase Data API with
// the publishable key only, and prints PASS or FAIL for each.
//
//   npm run check:access              logged out
//   npm run check:access -- --login   logged out, then as the kitchen account
//
// Reads SUPABASE_URL and SUPABASE_PUB from environment variables, or asks for
// them. Never reads .env files. Never prints the password or the token.
//
// PASS only for a permission refusal: error code 42501, PGRST202 for a
// function this role cannot see, or PGRST205 for a table this role cannot
// see. PGRST205 also appears when a table does not exist, so it counts only
// if the tables exist in the Table Editor; the script prints a note then. Any 2xx is FAIL, even an empty list. Any
// other error is FAIL too, because it does not prove that access is closed.

import { createInterface } from "node:readline/promises";
import process from "node:process";
import { pathToFileURL } from "node:url";

const TABLES = [
  "categories",
  "menu_items",
  "orders",
  "order_items",
  "order_status_history",
];

// Real argument names, so the Data API resolves the function and the refusal
// comes from permissions. Even if execute were granted, these calls change
// nothing: record_order rejects an empty order, and change_order_status
// rejects delivered -> new for an order that does not exist.
const FUNCTIONS = [
  {
    name: "record_order",
    args: {
      p_idempotency_key: "00000000-0000-4000-8000-000000000000",
      p_customer_first_name: "check",
      p_customer_family_name: "check",
      p_customer_phone: "0",
      p_order_type: "takeaway",
      p_items: [],
    },
  },
  {
    name: "change_order_status",
    args: {
      p_order_id: 0,
      p_expected_status: "delivered",
      p_new_status: "new",
      p_cancel_reason: null,
      p_changed_by: "00000000-0000-4000-8000-000000000000",
    },
  },
];

const TIMEOUT_MS = 15_000;

// Set when any table answered PGRST205, so the summary can print the note.
let tablesNotVisible = false;

// ---------- Input ----------

async function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/** New state for feedHidden. `seen` records raw input for diagnostics only. */
export function newHiddenState() {
  return {
    value: "",
    escape: null, // null | "esc" | "csi"
    done: false,
    cancelled: false,
    seen: { controlCodes: new Set(), escapeSequences: 0, ignoredLeadingNewline: false },
  };
}

/**
 * Feeds one chunk of raw-mode terminal input into the hidden-input state.
 * Pure, so it can be tested without a terminal.
 * - Enter (\r or \n) ends the input; a \n before any character is a leftover
 *   from the previous prompt (\r\n) and is ignored.
 * - Escape sequences are skipped: arrow keys, and bracketed paste markers
 *   ESC[200~ and ESC[201~ that terminals wrap around pasted text.
 * - Backspace (0x7f or 0x08) removes the last character.
 * - Ctrl+C cancels. Any other control character is ignored.
 */
export function feedHidden(state, chunk) {
  for (const ch of chunk) {
    if (state.done || state.cancelled) return state;
    const code = ch.codePointAt(0);

    if (state.escape === "esc") {
      state.escape = ch === "[" ? "csi" : null;
      continue;
    }
    if (state.escape === "csi") {
      if (code >= 0x40 && code <= 0x7e) state.escape = null; // final byte
      continue;
    }

    if (code < 0x20 || code === 0x7f) state.seen.controlCodes.add(code);

    if (ch === "\u001b") {
      state.escape = "esc";
      state.seen.escapeSequences += 1;
    } else if (ch === "\n" && state.value === "") {
      state.seen.ignoredLeadingNewline = true;
    } else if (ch === "\r" || ch === "\n") {
      state.done = true;
    } else if (ch === "\u0003") {
      state.cancelled = true;
    } else if (ch === "\u007f" || ch === "\b") {
      state.value = Array.from(state.value).slice(0, -1).join("");
    } else if (code >= 0x20) {
      state.value += ch;
    }
  }
  return state;
}

/** Describes a secret without revealing it. */
function describeSecret(value) {
  const chars = Array.from(value);
  const control = chars.some((c) => c.codePointAt(0) < 0x20 || c.codePointAt(0) === 0x7f);
  const nonAscii = chars.some((c) => c.codePointAt(0) > 0x7e);
  const edgeSpace = value !== value.trim();
  return `${chars.length} characters; control characters: ${control ? "YES" : "no"}; non-ASCII: ${nonAscii ? "YES" : "no"}; leading/trailing spaces: ${edgeSpace ? "YES" : "no"}`;
}

function describeRawInput(seen) {
  const codes = [...seen.controlCodes]
    .sort((a, b) => a - b)
    .map((c) => `0x${c.toString(16).padStart(2, "0")}`);
  return `control keys received: ${codes.join(", ") || "none"}; escape sequences skipped: ${seen.escapeSequences}; leftover newline ignored: ${seen.ignoredLeadingNewline ? "yes" : "no"}`;
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      reject(
        new Error(
          "Hidden input needs an interactive terminal (PowerShell or the VS Code terminal).",
        ),
      );
      return;
    }

    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();

    const state = newHiddenState();
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
    };
    const onData = (chunk) => {
      feedHidden(state, chunk);
      if (state.cancelled) {
        cleanup();
        reject(new Error("Cancelled."));
      } else if (state.done) {
        cleanup();
        resolve(state);
      }
    };
    stdin.on("data", onData);
  });
}

async function readSettings() {
  let url = process.env.SUPABASE_URL?.trim();
  if (!url) url = await ask("Supabase URL: ");
  let pub = process.env.SUPABASE_PUB?.trim();
  if (!pub) pub = await ask("Publishable key: ");

  url = url.replace(/\/+$/, "");
  if (!/^https:\/\/[^/\s]+$/.test(url)) {
    throw new Error("The URL must look like https://<project>.supabase.co");
  }
  if (!pub) throw new Error("The publishable key is required.");
  return { url, pub };
}

// ---------- Requests ----------

async function request(url, init) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  return { status: response.status, body, text };
}

function headers(pub, token) {
  const h = { apikey: pub, "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

/** Stops early if the key or URL is wrong, so a rejected key is never read as PASS. */
async function checkKey(url, pub) {
  let result;
  try {
    result = await request(`${url}/auth/v1/settings`, {
      headers: { apikey: pub },
    });
  } catch (error) {
    throw new Error(`Cannot reach ${url}: ${error.message}`);
  }
  if (result.status !== 200) {
    const reason = result.body?.message ?? result.body?.msg ?? "";
    throw new Error(
      `Supabase rejected the publishable key (HTTP ${result.status}${reason ? `: ${reason}` : ""}). No checks were run.`,
    );
  }
}

function verdict(kind, result) {
  const code = result.body?.code;
  const message = String(
    result.body?.message ?? result.body?.msg ?? result.text ?? "",
  )
    .replace(/\s+/g, " ")
    .slice(0, 100);

  if (result.status >= 200 && result.status < 300) {
    return { pass: false, detail: `HTTP ${result.status}: access granted` };
  }
  if (code === "42501") {
    return { pass: true, detail: `HTTP ${result.status} 42501 ${message}` };
  }
  if (kind === "function" && code === "PGRST202") {
    return {
      pass: true,
      detail: `HTTP ${result.status} PGRST202 function not visible to this role`,
    };
  }
  if (kind === "table" && code === "PGRST205") {
    return {
      pass: true,
      notVisible: true,
      detail: `HTTP ${result.status} PGRST205 table not visible to this role (only valid if the table exists)`,
    };
  }
  return {
    pass: false,
    detail: `HTTP ${result.status} ${code ?? ""} ${message} (not a permission refusal; check by hand)`,
  };
}

async function runChecks(url, pub, token, label) {
  console.log(`\n== ${label} ==`);
  const results = [];

  const run = async (kind, name, doRequest) => {
    let v;
    try {
      v = verdict(kind, await doRequest());
    } catch (error) {
      v = { pass: false, detail: `request failed: ${error.message}` };
    }
    results.push(v.pass);
    if (v.notVisible) tablesNotVisible = true;
    console.log(
      `${v.pass ? "PASS" : "FAIL"}  ${kind.padEnd(8)} ${name.padEnd(22)} ${v.detail}`,
    );
  };

  for (const table of TABLES) {
    await run("table", table, () =>
      request(`${url}/rest/v1/${table}?select=*&limit=1`, {
        headers: headers(pub, token),
      }),
    );
  }

  for (const fn of FUNCTIONS) {
    await run("function", fn.name, () =>
      request(`${url}/rest/v1/rpc/${fn.name}`, {
        method: "POST",
        headers: headers(pub, token),
        body: JSON.stringify(fn.args),
      }),
    );
  }

  const passed = results.filter(Boolean).length;
  console.log(`-- ${label}: ${passed}/${results.length} PASS`);
  return { passed, total: results.length };
}

// ---------- Login ----------

function roleFromToken(token) {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );
    return payload.app_metadata?.role ?? "(none)";
  } catch {
    return "(unreadable)";
  }
}

async function logIn(url, pub) {
  const email = await ask("Kitchen email: ");
  const hidden = await askHidden("Kitchen password (hidden): ");
  const password = hidden.value;

  // Diagnostics only: lengths and character classes, never the values.
  console.log(`Email received: ${describeSecret(email)}`);
  console.log(`Password received: ${describeSecret(password)}`);
  console.log(`Password input: ${describeRawInput(hidden.seen)}`);
  if (!password) throw new Error("Empty password received. No login was attempted.");

  const result = await request(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: headers(pub),
    body: JSON.stringify({ email, password }),
  });

  const token = result.body?.access_token;
  if (result.status !== 200 || !token) {
    const reason =
      result.body?.error_description ?? result.body?.msg ?? result.body?.message ?? "";
    throw new Error(`Login failed (HTTP ${result.status}${reason ? `: ${reason}` : ""}).`);
  }

  const role = roleFromToken(token);
  console.log(`Logged in. Role in token: ${role}`);
  if (role !== "kitchen") {
    console.log("WARNING: expected role kitchen. Log out and in again after setting the role.");
  }
  return token;
}

async function logOut(url, pub, token) {
  try {
    await request(`${url}/auth/v1/logout`, {
      method: "POST",
      headers: headers(pub, token),
    });
  } catch {
    // Not critical: the token expires on its own.
  }
}

// ---------- Main ----------

async function main() {
  const withLogin = process.argv.includes("--login");
  const { url, pub } = await readSettings();
  await checkKey(url, pub);

  const runs = [await runChecks(url, pub, null, "Logged out")];

  if (withLogin) {
    const token = await logIn(url, pub);
    try {
      runs.push(await runChecks(url, pub, token, "Logged in as kitchen"));
    } finally {
      await logOut(url, pub, token);
    }
  }

  const passed = runs.reduce((n, r) => n + r.passed, 0);
  const total = runs.reduce((n, r) => n + r.total, 0);
  const ok = passed === total;
  console.log(
    `\nSummary: ${passed}/${total} PASS. ${ok ? "Access is closed." : "Some checks FAILED."}`,
  );
  if (tablesNotVisible) {
    console.log(
      "NOTE: PGRST205 counts as PASS only if all 5 tables exist in the Table Editor. " +
        "If a table is missing, run the migrations first; PGRST205 then proves nothing.",
    );
  }
  process.exitCode = ok ? 0 : 1;
}

// Run only when executed directly, so feedHidden can be imported for testing.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`\nERROR: ${error.message}`);
    process.exitCode = 2;
  });
}
