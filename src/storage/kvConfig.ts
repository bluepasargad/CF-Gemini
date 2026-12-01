import { DEFAULT_CONFIG, ProxyConfig, normalizeConfig } from "../config/defaults";

const CONFIG_KV_KEY = "cf_gemini:config:v1";

// fallback فقط برای زمانی که در محیط محلی KV به Worker بایند نشده باشد
let memoryFallbackConfig: ProxyConfig = normalizeConfig(DEFAULT_CONFIG);

export interface KvEnv {
  CF_GEMINI_KV?: KVNamespace;
  PANEL_PATH?: string;
  SUB_PATH?: string;
}

export async function loadConfig(env: KvEnv): Promise<ProxyConfig> {
  if (env.CF_GEMINI_KV) {
    const raw = await env.CF_GEMINI_KV.get(CONFIG_KV_KEY, "json");
    if (raw && typeof raw === "object") {
      return normalizeConfig(raw as Partial<ProxyConfig>);
    }
    const initial = normalizeConfig(DEFAULT_CONFIG);
    await env.CF_GEMINI_KV.put(CONFIG_KV_KEY, JSON.stringify(initial));
    return initial;
  }

  return memoryFallbackConfig;
}

export async function saveConfig(
  env: KvEnv,
  incoming: Partial<ProxyConfig>
): Promise<ProxyConfig> {
  const current = await loadConfig(env);
  const next = normalizeConfig({
    ...current,
    ...incoming,
  });

  if (env.CF_GEMINI_KV) {
    await env.CF_GEMINI_KV.put(CONFIG_KV_KEY, JSON.stringify(next));
  } else {
    memoryFallbackConfig = next;
  }

  return next;
}
