// 运行时配置，全部来自环境变量（见 Dockerfile / compose）
export const SITE_URL = (process.env.SITE_URL || "https://aiforus.cv").replace(/\/$/, "");
// 浏览器能访问的论坛地址：发帖、回复、后台、图片都跳这里
export const FORUM_URL = (process.env.FORUM_URL || "https://bbs.aiforus.cv").replace(/\/$/, "");
// 服务端渲染时在 Docker 内网直连 Discourse（不绕 Cloudflare）
export const FORUM_INTERNAL_URL = (process.env.FORUM_INTERNAL_URL || FORUM_URL).replace(/\/$/, "");
export const FORUM_HOST = new URL(FORUM_URL).host;
export const SSO_SECRET = process.env.SSO_SECRET || "";
export const SESSION_SECRET = process.env.SESSION_SECRET || "";
// 管理员 API key：只用来"以某个已登录用户的身份"读数据（GET），不做任何写操作
export const FORUM_API_KEY = process.env.FORUM_API_KEY || "";
// 已登记的社员模块：{ "模块域名": "这个模块专用的登录密钥" }，每次登录时现读，加模块不用重启
export const MODULES_FILE = process.env.MODULES_FILE || "/app/modules.json";
