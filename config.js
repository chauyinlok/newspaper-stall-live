// 只填 Supabase Project URL 同 publishable key。
// Publishable key 本來就係俾瀏覽器用；真正權限由 schema.sql 入面嘅 RLS + RPC 控制。
// 絕對唔好填 secret key / service_role key。
window.APP_CONFIG = {
  SUPABASE_URL: "https://rygioasypljrfmzqpabh.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_IHL-E9vF6FOj0iAygpJwrQ_-EacZABw"
};
