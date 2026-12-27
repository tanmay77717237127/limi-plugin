import { staticFile } from "remotion";
// All content the video shows: images, logo and every line of on-screen copy. Swap these for your own product's.
// Layout and timing live in the scene files.
const CDN = "https://onai.b-cdn.net/tenants/cmnpvobxz000001pr1qriwxw6/wings";
// The four result shots shown in the chat reply.
export const SHOTS = ["7435ba5b-4776-4119-b4d3-30ca163dd634.jpg", "47ca9d92-f1ae-4bdf-bb0c-eedf37584d8b.jpg", "d2d2d73d-613e-451c-bf70-347bb5c31162.png", "c08ae4a5-5521-48d7-a069-e1b8faeee3fd.jpg"].map((s) => `${CDN}/${s}`);
// Where to anchor each crop in a square or tall tile so the bag (and the face where possible) stays in frame.
export const SHOT_POS = ["50% 10%", "50% 90%", "50% 40%", "50% 60%"];

// Bundled with the template in public/taste, so the example renders without the original CDN.
const look = (id: string) => staticFile(`taste/chat-${id}.jpeg`);
// Photos dropped into the upload card (first one is the one the cursor drags).
export const TASTE = [
  "1790626551892-c203c753-c97d-4d0b-8788-f0041c0d6616", // burgundy elevator
  "1790626551133-d83efff9-ee99-4af6-ac91-82034b801ac5", // luggage cart
  "1790626548112-2a8ea677-b911-4aff-9590-f070f003cb5c", // restaurant blazer
  "1790626549343-87813a3a-4bb4-4ef2-9692-eac1d811d046", // two women gold room
  "1790626550170-f5e5a4f3-02ac-42a7-978c-340f56388c6e", // elevator doorway
  "1790626547064-c3ccec19-ab0a-4f62-b02b-f15b23021f97", // corridor glance back
  "1790626545415-e0744970-fedc-4c0c-8c70-3b189b946154", // red velvet laugh
  "1790626542086-7b0de7b7-1e76-4a85-9126-9281dc009db9", // navy corridor
  "1790626539749-a3967c0f-486e-4234-ad97-b5ccfa51800b", // cart blazer
  "1790626538464-f91dfe32-269d-4f7f-b812-b232e5b91fd7", // two women elevator
].map(look);

// The product photo dragged into the chat composer.
export const PRODUCT = "https://onai.b-cdn.net/tenants/cmnpvobxz000001pr1qriwxw6/uploads/7a56eeb2-568a-4fd8-9aa1-27f6b0d37426.jpg";

// The app logo shown in the tool-result header.
export const LOGO = staticFile("limi-logo.png");

// The app the chat calls, and the tool whose result card shows the photos.
export const APP = "limi";
export const RESULT_TOOL = "get_generations";
export const RESULT_TITLE = "Generations";

// What the user types into the chat.
export const PROMPT = "Shoot a campaign for this bag in my hotel fall taste with Limi.";

// The tool-steps box, top to bottom: grey action, dark name, chevron if it opens.
export const STEP_LABELS = [
  { verb: "Shooting a campaign for your bag in your hotel fall look.", name: "" },
  { verb: "Loaded", name: "limi" },
  { verb: "Showed limi taste", name: "hotel fall", arrow: true },
  { verb: "Used limi: Generate several different shots", name: "beaded-bag-hotel-fall", arrow: true },
  { verb: "Used limi", name: "Wait for shots to finish", arrow: true },
];

// The assistant's reply, one string per paragraph.
export const REPLY = [
  "Here's your hotel fall campaign. Four shots of your beaded bag, in the dark wood and warm lamp light you saved.",
  "Every bead and flower matches your photo. Want a close-up of the bag next?",
];
