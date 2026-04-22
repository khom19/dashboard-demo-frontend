// Mock employee pool
const employees = [
  { name: 'สมชาย ใจดี',    empId: 'EMP001', dept: 'Operations' },
  { name: 'สมหญิง รักดี',  empId: 'EMP002', dept: 'Warehouse' },
  { name: 'วิชัย มีสุข',    empId: 'EMP003', dept: 'Logistics' },
  { name: 'นภา สว่างใจ',   empId: 'EMP004', dept: 'Operations' },
  { name: 'กิตติ พัฒนา',   empId: 'EMP005', dept: 'Security' },
  { name: 'อรุณ ทองดี',    empId: 'EMP006', dept: 'Logistics' },
  { name: 'ปิยะ ศรีสุข',   empId: 'EMP007', dept: 'Warehouse' },
  { name: 'มนัส เจริญ',    empId: 'EMP008', dept: 'Operations' },
  { name: 'รัตนา บุญมี',   empId: 'EMP009', dept: 'Security' },
  { name: 'ธนวัฒน์ สุดใจ', empId: 'EMP010', dept: 'Logistics' },
  { name: 'ศิริพร งามตา',   empId: 'EMP011', dept: 'Operations' },
  { name: 'ประเสริฐ ยอดเยี่ยม', empId: 'EMP012', dept: 'Warehouse' },
  { name: 'สุรศักดิ์ มั่นคง',  empId: 'EMP013', dept: 'Logistics' },
  { name: 'นันทนา สุขเกษม', empId: 'EMP014', dept: 'Security' },
  { name: 'วัชระ ดวงดี',    empId: 'EMP015', dept: 'Operations' },
  { name: 'ดารณี ศรีจันทร์', empId: 'EMP016', dept: 'Warehouse' },
  { name: 'ทวีศักดิ์ ภักดี',   empId: 'EMP017', dept: 'Logistics' },
  { name: 'จินตนา พลอยสวย', empId: 'EMP018', dept: 'Operations' },
  { name: 'เอกราช เก่งกาจ', empId: 'EMP019', dept: 'Security' },
  { name: 'พิมพา สุวรรณ',   empId: 'EMP020', dept: 'Warehouse' }
];

let dNum = 1;

// Seeded pseudo-random so data is stable per device name
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function fmtDate(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// Generate mock assignment data for a device
export function getEmployeeRecord(deviceName) {
  const rng = seededRandom(hashStr(deviceName));
  const unassigned = dNum % 6 == 0; // unassigned if dNum mod 6 equal to 0
  console.log(dNum);
  dNum += 1;

  // Build history (2–4 past assignments)
  const historyCount = Math.floor(rng() * 3) + 2;
  const history = [];
  let year = 2024;
  let month = 1;
  let day = 1;

  for (let i = 0; i < historyCount; i++) {
    const emp = employees[Math.floor(rng() * employees.length)];
    const durationDays = Math.floor(rng() * 80) + 20;
    const fromDate = fmtDate(year, month, day);

    // Advance by duration
    const d = new Date(fromDate);
    d.setDate(d.getDate() + durationDays);
    const toDate = fmtDate(d.getFullYear(), d.getMonth() + 1, d.getDate());

    history.push({ ...emp, from: fromDate, to: toDate });

    // Next period starts a few days after
    const gap = new Date(toDate);
    gap.setDate(gap.getDate() + Math.floor(rng() * 5) + 1);
    year = gap.getFullYear();
    month = gap.getMonth() + 1;
    day = gap.getDate();
  }

  if (unassigned) {
    return { current: null, history };
  }

  const currentEmp = employees[Math.floor(rng() * employees.length)];
  const sinceDate = fmtDate(year, month, day);

  return {
    current: { ...currentEmp, since: sinceDate },
    history,
  };
}

// Build a full map for a list of device names
export function buildEmployeeMap(deviceNames) {
  const map = {};
  dNum = 1;
  deviceNames.forEach(name => {
    map[name] = getEmployeeRecord(name);
  });
  return map;
}