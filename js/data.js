// ============================================================
// Stylcetics — content sourced from stylcetics.com and owner photos
// ============================================================

function workPhoto(name) {
  const base = `assets/images/work/${name}`;
  return {
    image: `${base}-1280.jpg`,
    webp: `${base}-1280.webp`,
    srcsetWebp: `${base}-640.webp 640w, ${base}-1280.webp 1280w, ${base}-1920.webp 1920w`
  };
}

window.STYLCETICS_DATA = {
  taglines: [
    "Elevated spaces, thoughtfully styled.",
    "Designing spaces with intention, texture, and soul.",
    "Where thoughtful design meets everyday living."
  ],

  chapters: [
    { id: "hero", label: "00", title: "Arrival", range: [0.0, 0.22] },
    {
      id: "dining",
      label: "01",
      title: "Kitchen & Dining",
      range: [0.22, 0.44]
    },
    {
      id: "details",
      label: "02",
      title: "Styling Details",
      range: [0.44, 0.68]
    },
    {
      id: "living",
      label: "03",
      title: "Living Spaces",
      range: [0.68, 0.90]
    },
    {
      id: "outro",
      label: "04",
      title: "Curated Harmony",
      range: [0.90, 1.01]
    }
  ],

  palette: [
    { name: "Deep Teal", hex: "#1B4D4F", note: "Geometric accent walls" },
    { name: "Mustard Lacquer", hex: "#C4A035", note: "Kitchen cabinetry" },
    { name: "Navy Tray", hex: "#1E2F4A", note: "Primary bedroom ceiling" },
    { name: "Blush Panel", hex: "#C9A394", note: "Greek-key millwork" },
    { name: "Charcoal Panel", hex: "#2C2C2C", note: "Bedroom feature wall" },
    { name: "Antique Brass", hex: "#C6A468", note: "Warm metallic accent" }
  ],

  featured: [
    {
      id: "teal-living",
      title: "Teal geometric living room",
      category: "Living Spaces",
      ...workPhoto("teal-living"),
      alt: "Open-plan living room with a teal geometric accent wall, gray sectional, and view into the kitchen"
    },
    {
      id: "navy-bedroom",
      title: "Navy tray-ceiling primary bedroom",
      category: "Bedroom Retreats",
      ...workPhoto("navy-bedroom"),
      alt: "Primary bedroom with a navy tray ceiling, wood-slat headboard feature, and sage bedding"
    },
    {
      id: "mustard-kitchen",
      title: "Mustard kitchen with granite island",
      category: "Kitchen & Dining",
      ...workPhoto("mustard-kitchen"),
      alt: "Kitchen with mustard cabinets, granite island, stainless appliances, and a view into the living room"
    },
    {
      id: "charcoal-bedroom",
      title: "Charcoal paneled bedroom",
      category: "Bedroom Retreats",
      ...workPhoto("charcoal-bedroom"),
      alt: "Bedroom with a charcoal paneled accent wall, brass sconces, and white bedding"
    },
    {
      id: "blush-office",
      title: "Blush Greek-key guest room",
      category: "Living Spaces",
      ...workPhoto("blush-office"),
      alt: "Home office and guest room with a blush Greek-key paneled wall and wood-slat window frame"
    }
  ],

  portfolio: [
    {
      id: "teal-living",
      title: "Teal Geometric Living Room",
      category: "Living Spaces",
      ...workPhoto("teal-living"),
      aspect: "wide",
      year: "Owner photograph",
      location: "Open-plan living",
      alt: "Open-plan living room with a teal geometric accent wall, gray sectional sofa, gallery art, and kitchen beyond",
      summary: "A teal geometric accent wall anchors the media zone while the open plan keeps the kitchen and living room in one conversation.",
      intent: "Color, art, and a clear furniture grouping give the room a finished point of view without closing off everyday circulation.",
      materials: ["Teal geometric millwork", "Gray sectional", "Gallery wall", "Warm wood flooring", "Open kitchen sightline"]
    },
    {
      id: "navy-bedroom",
      title: "Navy Tray-Ceiling Primary Bedroom",
      category: "Bedroom Retreats",
      ...workPhoto("navy-bedroom"),
      aspect: "tall",
      year: "Owner photograph",
      location: "Primary suite",
      alt: "Primary bedroom with a navy tray ceiling, vertical wood slats behind the bed, and sage green bedding",
      summary: "A navy tray ceiling and vertical wood slats frame the bed, with sage bedding and brass lighting keeping the room restful.",
      intent: "Architectural color on the ceiling and headboard wall gives the suite a hotel-like envelope while the furnishings stay livable.",
      materials: ["Navy tray ceiling", "Wood slat feature", "Tufted bed", "Sage bedding", "Brass drum pendant"]
    },
    {
      id: "charcoal-bedroom",
      title: "Charcoal Paneled Bedroom",
      category: "Bedroom Retreats",
      ...workPhoto("charcoal-bedroom"),
      aspect: "tall",
      year: "Owner photograph",
      location: "Bedroom",
      alt: "Bedroom with a charcoal paneled wall, brass sconces, framed art, and a rust throw across white bedding",
      summary: "Charcoal paneling, brass sconces, and a rust throw turn a compact bedroom into a composed retreat.",
      intent: "A single dark wall carries the architecture; lighter bedding and warm metal keep the room from feeling heavy.",
      materials: ["Charcoal paneling", "Brass sconces", "White bedding", "Rust throw", "Wood nightstands"]
    },
    {
      id: "blush-office",
      title: "Blush Greek-Key Guest Room",
      category: "Living Spaces",
      ...workPhoto("blush-office"),
      aspect: "tall",
      year: "Owner photograph",
      location: "Guest room and office",
      alt: "Guest room and home office with a blush Greek-key paneled wall, blue daybed, and wood-slat window surround",
      summary: "Blush Greek-key paneling, a wood-slat window frame, and a daybed let one room work as both office and guest space.",
      intent: "Patterned millwork and a dual-purpose layout make a small room feel considered from the desk to the daybed.",
      materials: ["Blush Greek-key paneling", "Wood slat window frame", "Blue daybed", "Sage accent wall", "Brass floor lamp"]
    },
    {
      id: "mustard-kitchen",
      title: "Mustard Kitchen & Granite Island",
      category: "Kitchen & Dining",
      ...workPhoto("mustard-kitchen"),
      aspect: "wide",
      year: "Owner photograph",
      location: "Kitchen",
      alt: "Kitchen with mustard yellow cabinets, granite counters, a farmhouse sink island, and a view into the living room",
      summary: "Mustard cabinetry and a granite island give the kitchen a confident color story that still opens to the living room.",
      intent: "Saturated cabinets, practical storage, and a clear work aisle keep the kitchen useful for daily cooking and gathering.",
      materials: ["Mustard cabinets", "Granite island", "Stainless appliances", "Farmhouse sink", "Patterned runner"]
    },
    {
      id: "golden-living",
      title: "Golden-Hour Living Sanctuary",
      category: "Living Spaces",
      ...workPhoto("golden-living"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Residential living room",
      alt: "Open living area with a wood media console, wall-mounted television, sage seating, and woven window shades",
      summary: "Layered seating, a wood media console, and woven shades make the living room feel elevated and livable.",
      intent: "Furniture placement follows the light and the architecture so the room can hold both quiet evenings and everyday use.",
      materials: ["Wood media console", "Sage seating", "Woven shades", "Layered textiles"]
    },
    {
      id: "rust-living",
      title: "Layered Living Room",
      category: "Living Spaces",
      ...workPhoto("rust-living"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Residential living room",
      alt: "Styled living room with layered soft furnishings and warm natural light",
      summary: "Soft furnishings, warm light, and collected objects give the living room a personal, finished feel.",
      intent: "Texture and color are layered so the room reads as styled without losing comfort.",
      materials: ["Layered textiles", "Warm natural light", "Collected accessories"]
    },
    {
      id: "floral-bedroom",
      title: "Morning-Light Bedroom",
      category: "Bedroom Retreats",
      ...workPhoto("floral-bedroom"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Bedroom",
      alt: "Serene bedroom with layered linen bedding and soft ambient light",
      summary: "Layered linen and soft light keep the bedroom calm, personal, and ready for rest.",
      intent: "The bedroom is treated as a sanctuary: quiet materials, considered proportion, and warmth.",
      materials: ["Layered linen", "Soft ambient light", "Quiet palette"]
    },
    {
      id: "dark-kitchen",
      title: "Kitchen as Gathering Room",
      category: "Kitchen & Dining",
      ...workPhoto("dark-kitchen"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Kitchen",
      alt: "Kitchen and dining space with warm tones, considered surfaces, and curated objects",
      summary: "Warm surfaces and curated objects make the kitchen feel as intentional as the rooms around it.",
      intent: "Daily routines stay practical while the finishes and styling keep the heart of the home beautiful.",
      materials: ["Warm surfaces", "Curated objects", "Everyday function"]
    },
    {
      id: "patio-dining",
      title: "Dining Set for Gathering",
      category: "Kitchen & Dining",
      ...workPhoto("patio-dining"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Dining",
      alt: "Styled dining area with a set table and warm ambient light",
      summary: "A considered table setting and warm light set the tone before the meal.",
      intent: "Dining is styled as a daily ritual, with function and atmosphere given equal weight.",
      materials: ["Set table", "Warm ambient light", "Gathering layout"]
    },
    {
      id: "wavy-mirror",
      title: "Sculptural Mirror Detail",
      category: "Styling Details",
      ...workPhoto("wavy-mirror"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Styling vignette",
      alt: "Interior styling detail with a sculptural mirror and layered accessories",
      summary: "A sculptural mirror and small accessories show how details finish a room.",
      intent: "Layering texture, color, and intentional objects is what makes a styled space feel complete.",
      materials: ["Sculptural mirror", "Layered accessories", "Intentional styling"]
    },
    {
      id: "coffee-table",
      title: "Coffee Table Study",
      category: "Styling Details",
      ...workPhoto("coffee-table"),
      aspect: "tall",
      year: "Studio portfolio",
      location: "Living room vignette",
      alt: "Close view of a styled coffee table with books, objects, and natural texture",
      summary: "Books, objects, and natural texture keep the coffee table useful and composed.",
      intent: "Small surfaces carry the same intention as the larger architecture of the room.",
      materials: ["Styled books", "Natural texture", "Tabletop objects"]
    }
  ],

  consultations: [
    {
      id: "virtual-consult",
      badge: "Virtual · 60 minutes",
      name: "Virtual Design Consultation",
      priceLabel: "$125",
      priceNote: "60-minute session",
      duration: "Video consultation",
      description: "A focused session for clarity on layout, styling, and next steps from anywhere.",
      deliverables: [
        "Design Clarity",
        "Layout Feedback",
        "Styling Advice",
        "Budget Recommendations"
      ],
      featured: false
    },
    {
      id: "styling-refresh",
      badge: "Per room",
      name: "Styling & Refresh Session",
      priceLabel: "$350–$500",
      priceNote: "per room",
      duration: "Refresh an existing space",
      description: "A room-by-room refresh that keeps what already works and gives the space a new point of view.",
      deliverables: [
        "Refreshing Existing Space",
        "New Look Mood Board",
        "Curated Shopping List"
      ],
      featured: true
    },
    {
      id: "full-room-guidance",
      badge: "Per room",
      name: "Full Room Design Guidance",
      priceLabel: "$750–$1,200",
      priceNote: "per room",
      duration: "Concept through styling plan",
      description: "A complete room direction covering concept, layout, furniture, and a full styling plan.",
      deliverables: [
        "Concept Development",
        "Layout Guidance",
        "Furniture Selections",
        "Complete Styling Plan"
      ],
      featured: false
    }
  ],

  addons: [
    {
      kicker: "In-Person",
      name: "Dallas Consultation",
      price: "$150 Add-on"
    },
    {
      kicker: "Savings",
      name: "Additional Room",
      price: "10–15% Discount"
    },
    {
      kicker: "Expert Help",
      name: "Shopping Assistance",
      price: "Starting at $100"
    }
  ],

  process: [
    {
      step: "01",
      title: "Book a consultation",
      text: "Reserve a time on Calendly and share the room, goals, and timing that matter most."
    },
    {
      step: "02",
      title: "Walk the space together",
      text: "The session covers layout, palette, and how you actually live in the room."
    },
    {
      step: "03",
      title: "Receive clear direction",
      text: "Leave with styling advice, a shopping list, or a fuller room plan, depending on the service."
    },
    {
      step: "04",
      title: "Style with confidence",
      text: "Put the plan in place knowing each choice is tied to how the room should feel and function."
    }
  ]
};
