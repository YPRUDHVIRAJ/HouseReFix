export const services = [
  { name: 'Plumbing', icon: '◉', description: 'Leaks, taps & pipes', price: 'From ₹299' },
  { name: 'Electrical', icon: 'ϟ', description: 'Wiring, lights & fans', price: 'From ₹299' },
  { name: 'Deep cleaning', icon: '✳', description: 'A fresh start at home', price: 'From ₹799' },
  { name: 'Painting', icon: '▰', description: 'Walls & touch-ups', price: 'Free estimate' },
  { name: 'Carpentry', icon: '⌂', description: 'Doors, shelves & repairs', price: 'From ₹399' },
  { name: 'Appliance repair', icon: '▣', description: 'Keep things running', price: 'From ₹399' },
];

export const bookingStatuses = [
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
] as const;

export function formatStatus(status: string) {
  return status.replace('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatDate(date: Date) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
