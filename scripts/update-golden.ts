import { writeFileSync } from 'node:fs';
import { GOLDEN_PATH, computeGolden } from '../tests/golden';

writeFileSync(GOLDEN_PATH, `${JSON.stringify(computeGolden(), null, 2)}\n`);
console.log(`Wrote ${GOLDEN_PATH.pathname}`);
