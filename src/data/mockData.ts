export interface PresetPrompt {
  id: string;
  title: string;
  room: string;
  category: string;
  text: string;
  imageKey?: string;
}

export const SAMPLE_PROMPTS: PresetPrompt[] = [
  {
    id: "p1",
    title: "Room 204 Fan Breakdown",
    room: "204",
    category: "Fan/AC",
    text: "Room 204 fan is not working and the classroom is very hot.",
    imageKey: "fan",
  },
  {
    id: "p2",
    title: "Lab 302 Projector Flickering",
    room: "302",
    category: "Projector",
    text: "Overhead projector in Lab 302 keeps flickering yellow and turning off in the middle of Python lecture.",
    imageKey: "projector",
  },
  {
    id: "p3",
    title: "LH-101 AC Water Leakage",
    room: "101",
    category: "Water Leakage",
    text: "AC unit in LH 101 is dripping water continuously onto row 2 benches, creating an electrical and slip hazard.",
    imageKey: "leak",
  },
  {
    id: "p4",
    title: "Room 105 Wi-Fi Dead Zone",
    room: "105",
    category: "Wi-Fi/Technical",
    text: "Campus Wi-Fi is completely down in Seminar Room 105, students cannot submit assignment portal forms.",
    imageKey: "wifi",
  },
  {
    id: "p5",
    title: "Electrical Switch Sparking",
    room: "204",
    category: "Electrical",
    text: "Wall power socket near teacher podium in Room 204 produced a spark when plugging laptop charger.",
    imageKey: "electrical",
  },
  {
    id: "p6",
    title: "Broken Bench & Desks",
    room: "101",
    category: "Furniture",
    text: "Two wooden desks in back row of Room 101 are cracked and shaking badly.",
    imageKey: "furniture",
  },
];

// Clean SVGs for demo photo attachments
export const PRESET_IMAGES: Record<string, string> = {
  fan: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%231e293b"/><circle cx="200" cy="150" r="40" fill="%23475569"/><line x1="200" y1="150" x2="200" y2="40" stroke="%2394a3b8" stroke-width="12" stroke-linecap="round"/><line x1="200" y1="150" x2="290" y2="210" stroke="%2394a3b8" stroke-width="12" stroke-linecap="round"/><line x1="200" y1="150" x2="110" y2="210" stroke="%2394a3b8" stroke-width="12" stroke-linecap="round"/><circle cx="200" cy="150" r="14" fill="%23ef4444"/><text x="200" y="270" fill="%23f8fafc" font-size="14" font-family="sans-serif" text-anchor="middle">CEILING FAN MALFUNCTION - ROOM 204</text></svg>`,
  projector: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%230f172a"/><rect x="100" y="90" width="200" height="100" rx="8" fill="%23334155"/><circle cx="250" cy="140" r="28" fill="%23eab308"/><circle cx="250" cy="140" r="18" fill="%23fef08a"/><path d="M250 140 L380 70 L380 210 Z" fill="rgba(234, 179, 8, 0.2)"/><text x="200" y="260" fill="%23e2e8f0" font-size="14" font-family="sans-serif" text-anchor="middle">OPTICAL PROJECTOR LAMP FLICKER - LAB 302</text></svg>`,
  leak: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%230c4a6e"/><rect x="80" y="50" width="240" height="70" rx="6" fill="%2338bdf8"/><path d="M200 120 C 190 140, 190 160, 200 175 C 210 160, 210 140, 200 120 Z" fill="%237dd3fc"/><ellipse cx="200" cy="240" rx="90" ry="24" fill="%230284c7" opacity="0.6"/><text x="200" y="280" fill="%23ffffff" font-size="14" font-family="sans-serif" text-anchor="middle">AC CONDENSATE LEAKAGE - LH 101</text></svg>`,
  wifi: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%2318181b"/><circle cx="200" cy="220" r="12" fill="%23ef4444"/><path d="M160 180 A 60 60 0 0 1 240 180" stroke="%23ef4444" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M130 140 A 100 100 0 0 1 270 140" stroke="%23ef4444" stroke-width="8" stroke-dasharray="10,10" fill="none" stroke-linecap="round"/><line x1="120" y1="120" x2="280" y2="240" stroke="%23ef4444" stroke-width="8"/><text x="200" y="270" fill="%23f43f5e" font-size="14" font-family="sans-serif" text-anchor="middle">AP ROUTER DISCONNECT - HALL 105</text></svg>`,
  electrical: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%23292524"/><rect x="130" y="70" width="140" height="150" rx="10" fill="%2357534e"/><circle cx="170" cy="145" r="8" fill="%231c1917"/><circle cx="230" cy="145" r="8" fill="%231c1917"/><polygon points="200,80 180,130 210,130 190,180 230,120 200,120" fill="%23f59e0b"/><text x="200" y="260" fill="%23fbbf24" font-size="14" font-family="sans-serif" text-anchor="middle">PODIUM OUTLET SPARK HAZARD</text></svg>`,
  furniture: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%231c1917"/><rect x="80" y="100" width="240" height="24" rx="4" fill="%23a8a29e"/><line x1="110" y1="124" x2="100" y2="230" stroke="%2378716c" stroke-width="10" stroke-linecap="round"/><line x1="290" y1="124" x2="310" y2="230" stroke="%23dc2626" stroke-width="10" stroke-linecap="round" stroke-dasharray="6,6"/><text x="200" y="270" fill="%23e7e5e4" font-size="14" font-family="sans-serif" text-anchor="middle">DAMAGED DESK SUPPORT BRACKET</text></svg>`,
};
