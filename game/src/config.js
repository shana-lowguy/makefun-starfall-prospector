// Starfall Prospector — configuration: the world, the ship and the survey sites.
// All numbers are game design, tuned so a full survey run takes about 3-4 minutes.
export const CONFIG = {
  worldWidth: 3600,
  worldHeight: 2400,
  viewWidth: 1280,
  viewHeight: 800,
  shipRadius: 14,
  thrustAccel: 260, // px/s^2
  turnRate: 3.4, // rad/s
  brakeRate: 0.25, // velocity kept per second while braking (strong brake)
  drag: 0.12, // velocity lost per second in open space
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurn: 7, // per second of thrust
  fuelRegen: 2.2, // per second while not thrusting (solar recharge)
  scanRange: 120, // px beyond a body's radius
  scanTime: 1.2, // seconds to complete a scan
  // Survey sites: name, resource, colour, orbit radius from home, angle, size.
  sites: [
    { id: 'vespera', name: 'Vespera', kind: 'Desert world', resource: 'ore', amount: 40, color: '#e0a458', radius: 64, orbit: 520, angle: 0.6 },
    { id: 'keth', name: 'Keth Prime', kind: 'Ocean world', resource: 'ice', amount: 35, color: '#5fb8e0', radius: 58, orbit: 780, angle: 2.2 },
    { id: 'icemere', name: 'Icemere', kind: 'Ice moon', resource: 'ice', amount: 30, color: '#cfe8f5', radius: 40, orbit: 980, angle: 3.6 },
    { id: 'cinder', name: 'Cinder Row', kind: 'Volcanic belt', resource: 'ore', amount: 55, color: '#e06a4a', radius: 48, orbit: 1150, angle: 4.8 },
    { id: 'derelict', name: 'Derelict K-77', kind: 'Wrecked station', resource: 'exotic', amount: 20, color: '#b48ce0', radius: 44, orbit: 1350, angle: 1.4 },
    { id: 'choir', name: 'The Hollow Choir', kind: 'Anomaly', resource: 'exotic', amount: 25, color: '#7fe0c0', radius: 52, orbit: 1500, angle: 5.6 },
  ],
  prices: { ore: 12, ice: 9, exotic: 40 }, // credits per unit
  homeName: 'Meridian Gate',
};
