/**
 * Versi bahasa Inggris dari basis pengetahuan FAQ (lib/kb.ts).
 * Kunci = id FAQ. Isi harus sama maknanya dengan versi Indonesia.
 */
import type { FaqCat } from "./kb";

export const FAQ_CAT_EN: Record<FaqCat, string> = {
  "Mengenal Lumelle": "About Lumelle",
  "Mulai memakai": "Getting started",
  "Pesanan & tim": "Orders & team",
  "Produk & harga": "Products & pricing",
  "Stok & keuangan": "Stock & finance",
  "Website toko": "Shop website",
  "Asisten AI": "AI assistant",
  "Ruang kerja 3D": "3D workspace",
  "Akun & keamanan": "Account & security",
};

export const FAQ_EN: Record<string, { q: string; a: string; keys: string[] }> = {
  apa: {
    q: "What kind of app is Lumelle?",
    a: "Lumelle is an online workspace for home-based handmade SMEs, such as knitting, embroidery, macramé, scented candles, soap, or woodcraft. In one place you can record orders, keep a product catalogue, calculate a fair selling price, track material and tool stock, record money in and out, split work among your team, and build your own shop website.",
    keys: ["what", "app", "lumelle", "about", "purpose", "use"],
  },
  "untuk-siapa": {
    q: "Who is Lumelle for?",
    a: "For makers of handmade products (knitting, sewing, embroidery, candles, soap, wood, pottery, beads, and the like) who sell from home, alone or with a few employees. The interface is kept simple and there is an Easy Mode with larger text, so it stays comfortable for people who aren't used to apps.",
    keys: ["who", "for", "maker", "crafter", "sme", "beginner", "home"],
  },
  marketplace: {
    q: "Is Lumelle a marketplace? Is there a sales commission?",
    a: "No. Lumelle doesn't process payments and doesn't take a cut of your sales. Buyers order through your shop website or chat, and you arrange payment directly with them as usual (bank transfer, cash on delivery, and so on).",
    keys: ["marketplace", "commission", "cut", "pay", "payment", "fee", "cost", "transfer"],
  },
  gratis: {
    q: "Is Lumelle free?",
    a: "Yes, every feature can be used for free. AI features have a daily quota so it's fair for all shops. If the quota runs out, the app keeps working with a simpler automatic assistant.",
    keys: ["free", "pay", "price", "subscription", "cost"],
  },
  daftar: {
    q: "How do I get started?",
    a: "Press Sign up and fill in your name, shop name, email, and password. After signing in, follow the First steps box on the Overview: fill in your city & WhatsApp, add your first product, calculate a fair price, then publish your website. If you'd like to look around first, press Try the demo account on the Home page.",
    keys: ["start", "sign", "signup", "register", "account", "begin", "new"],
  },
  demo: {
    q: "Can I try it without signing up?",
    a: "Yes. On the Home or Sign in page there's a Try the demo account button (as the shop owner) and Try as an employee. It contains a sample shop “Looma” complete with orders, products, stock, and a team, so you can try every feature.",
    keys: ["demo", "try", "without", "sample", "test"],
  },
  hp: {
    q: "Can I use it on my phone?",
    a: "Yes. Lumelle runs in the browser on phones, tablets, and laptops with no app to install. On phones the layout adapts to the screen automatically and there are arrow buttons for walking in the 3D room.",
    keys: ["phone", "mobile", "android", "iphone", "tablet", "install", "app"],
  },
  "mode-mudah": {
    q: "The text is too small, can it be bigger?",
    a: "Yes. Open Settings and turn on Easy Mode. Text and buttons become larger throughout the studio. There's also an option to turn off sound effects there.",
    keys: ["text", "font", "small", "big", "large", "easy", "mode", "sound"],
  },
  pesanan: {
    q: "How do I record an order?",
    a: "Open the Orders menu and press New order. You can also paste a buyer's WhatsApp chat into Read from chat, and AI tidies it into an order card. Orders from the form on your shop website come in automatically. Every order has 4 stages: New, In progress, Ready to ship, Done. New orders also go automatically to the shop owner's My tasks and show a notification on the bell icon.",
    keys: ["order", "record", "new", "chat", "whatsapp", "stage"],
  },
  kapasitas: {
    q: "How does Lumelle know an order can be finished on time?",
    a: "From the work hours you set in Settings (hours per day and days per week) and the estimated work time of each order. Lumelle builds a queue from the nearest deadline and estimates the finish date. If something is at risk of being late, you're warned early.",
    keys: ["time", "deadline", "late", "finish", "capacity", "estimate", "queue"],
  },
  tim: {
    q: "How do I split work among employees?",
    a: "Open Team & Tasks, Manage work tab. Choose an order, press Assign task, choose the person, number of pieces, deadline (date and time), and a note. One order can be split among several people. Employees see their tasks in the My tasks tab with deadlines and buyer contacts, then mark Start and Done (a proof photo can be attached). Tasks can also be moved to someone else or back to the owner. When all parts are done, the order moves to Ready to ship automatically.",
    keys: ["team", "employee", "staff", "split", "assign", "task", "work"],
  },
  rekap: {
    q: "Can I see each employee's work results?",
    a: "Yes. In Team & Tasks → Manage work → Recap per person, choose an employee's name to see the orders they finished, number of pieces, the value of their work, and on-time percentage over 30 days, 3 months, or all time.",
    keys: ["recap", "result", "report", "employee", "performance", "history"],
  },
  foto: {
    q: "What is autofill from a photo?",
    a: "When adding a product, choose a photo of your work and press Autofill. AI looks at the photo and writes the name, category, description, colours, keywords, care instructions, and estimated work time. You just check it, fill in the price, and save.",
    keys: ["photo", "autofill", "picture", "image", "ai", "product", "detail"],
  },
  kategori: {
    q: "Can I add my own product categories?",
    a: "Yes. In the Category field, open the list and choose Add new category. Your categories are saved to the shop account and appear in every feature that uses categories, such as Products and Fair Price. Material units in Inventory can be added the same way.",
    keys: ["category", "add", "own", "custom", "unit"],
  },
  "harga-adil": {
    q: "How do I calculate a selling price with Fair Price?",
    a: "There are 3 steps. 1) Fill in the materials used: type casually like a chat and press Read with AI, or add rows yourself. 2) Fill in how many pieces it makes and the work time per piece. 3) Set the hourly wage, other small costs (electricity, packaging), and profit. The result appears right away: cost per piece, suggested retail price, and wholesale price. Save it to an existing product or make it a new product.",
    keys: ["price", "fair", "calculate", "selling", "cost", "pricing", "hpp"],
  },
  upah: {
    q: "Why is the work wage included?",
    a: "Because the time spent making a piece is work. Many makers only count material costs and lose out on their labour without realising. Fair Price includes an hourly wage so your selling price pays for both the materials and your effort.",
    keys: ["wage", "labour", "labor", "work", "hour", "why"],
  },
  persediaan: {
    q: "What's the difference between materials and tools in Inventory?",
    a: "Materials are used up when making products (yarn, fabric, wax, packaging). Tools are used repeatedly (scissors, needles, moulds, brushes). Both can have a safe level. If the stock is at or below that level, the item is flagged as running low.",
    keys: ["inventory", "stock", "material", "tool", "difference", "low"],
  },
  kulakan: {
    q: "When I buy materials, do I have to record it twice?",
    a: "No. In Inventory press Buy on the item, fill in the amount and the money paid. The stock goes up and the expense is recorded in Finance automatically under the Materials & tools category.",
    keys: ["buy", "restock", "purchase", "twice", "expense", "material"],
  },
  keuangan: {
    q: "What is recorded in Finance?",
    a: "Money in from orders marked paid, expenses from material purchases, and manual records you add. You can filter by the last 3 days, 1 week, this month, 1 month, 1 year, or your own dates. There are charts, a table, a summary per category, and a comparison with the previous period.",
    keys: ["finance", "money", "income", "expense", "report", "chart"],
  },
  website: {
    q: "How do I make a shop website?",
    a: "Open Shop Website and press Open website editor. Drag widgets from the left onto the page (Cover, Catalogue, Gallery, Order form, Q&A, and more), click text to type directly, choose a theme, then check how it looks on Laptop, Tablet, and Phone. Press Publish and share the link. No coding needed.",
    keys: ["website", "site", "web", "shop", "make", "editor", "publish"],
  },
  "website-pesanan": {
    q: "Can buyers order through the website?",
    a: "Yes. Add the Order form widget. Buyers fill in their name, contact, items (several products at once), quantity, and the date they need it. The orders go straight to the Orders menu marked as from the Website. There's also a WhatsApp chat button.",
    keys: ["buyer", "order", "website", "form", "customer"],
  },
  jelajah: {
    q: "What is the Explore page?",
    a: "Explore lists the shops that have published their website on Lumelle. Buyers can search by shop name, city, or type of craft, so your shop is easier to find.",
    keys: ["explore", "find", "shops", "list", "search", "mall"],
  },
  "ai-apa": {
    q: "What can the AI in Lumelle help with?",
    a: "AI helps with six things: filling in product sheets from photos, tidying WhatsApp chats into order cards, reading shopping notes for Fair Price, writing cover text and the shop story for your website, giving weekly suggestions from your shop numbers, and answering questions on this FAQ page.",
    keys: ["ai", "help", "what", "assistant", "gemini"],
  },
  "ai-habis": {
    q: "What if AI is unavailable or the quota runs out?",
    a: "Every feature keeps working. Lumelle uses a simple automatic assistant as a backup, such as a shopping-note reader and a chat reader that work without AI. Results are marked so you know and can check them.",
    keys: ["ai", "quota", "unavailable", "down", "limit", "backup"],
  },
  "ai-data": {
    q: "Is buyer data sent to the AI?",
    a: "Only the part that needs to be read for the feature you press, such as a product photo or chat text you paste. Weekly suggestions only use summary shop numbers, not buyer data.",
    keys: ["data", "privacy", "buyer", "ai", "safe", "sent"],
  },
  "3d": {
    q: "What is the 3D workspace?",
    a: "The Lumelle studio can appear as a cheerful 3D room. Every feature is an object in the room, for example a corkboard for Orders, a shelf for Products, and a cupboard for Inventory. Click the object, the camera moves closer, then press Open to open the feature in a wide view.",
    keys: ["3d", "room", "workspace", "object", "studio"],
  },
  jalan: {
    q: "How do I walk around the 3D room?",
    a: "Press Walk mode in the top right corner. On a laptop, use W A S D or the arrow keys to walk and drag the mouse to look around. On phones and tablets, use the on-screen arrow buttons and swipe the screen to turn. Press See all to view the whole room again.",
    keys: ["walk", "move", "wasd", "arrow", "3d", "control"],
  },
  "2d": {
    q: "My phone feels slow, can I use it without 3D?",
    a: "Yes. Press the 2D button in the top corner to switch to the regular view with a side menu. Your choice is remembered for your next visit.",
    keys: ["2d", "slow", "heavy", "without", "3d", "lag"],
  },
  terkunci: {
    q: "Why do some objects have a padlock?",
    a: "Padlocked objects are features not yet opened for your account. Employees can only open features the shop owner has ticked in Manage Users.",
    keys: ["lock", "locked", "padlock", "access", "why"],
  },
  "akun-karyawan": {
    q: "How do I create accounts for employees?",
    a: "The shop owner opens Manage Users and presses Add user. Fill in the name, username, and password, then tick the features they may open, for example only seeing tasks, or managing orders too. There are quick presets: Maker, Order admin, and Deputy owner. Employees sign in through the Sign in page with that username.",
    keys: ["employee", "account", "user", "create", "staff", "add"],
  },
  "hak-akses": {
    q: "What access can be set?",
    a: "Almost everything: viewing or managing orders, seeing prices and marking paid, deleting orders, managing products and seeing their cost, using and saving Fair Price, using and buying stock, viewing and recording finances, editing and publishing the website, seeing own tasks or assigning tasks, and changing the shop profile. Manage Users is only for the owner.",
    keys: ["access", "permission", "rights", "role", "set"],
  },
  lupa: {
    q: "How do I change my password?",
    a: "Open Settings and fill in your old and new password (at least 8 characters). If an employee forgets their password, the shop owner can set a new one from Manage Users.",
    keys: ["password", "forgot", "change", "reset"],
  },
};

export const APP_BRIEF_EN_NOTE =
  "The facts above are written in Indonesian; the English interface uses these names: Overview, Orders (stages New, In progress, Ready to ship, Done), Products, Fair Price, Inventory, Finance, Shop Website, Team & Tasks (My tasks, Manage work), Manage Users, Settings, Explore.";

const STOP_EN = new Set(
  "the a an and or to of in on for with what how is are can do does i my me you your it this that be will there any about please".split(" ")
);

export function tokensEn(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w))
    .filter((w) => w.length > 1 && !STOP_EN.has(w));
}
