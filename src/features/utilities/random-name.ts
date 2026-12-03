import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const FIRST = ["Ada", "Linus", "Grace", "Alan", "Katherine", "Barbara", "Dennis", "Radia", "Tim", "Margaret", "Ken", "Frances", "Guido", "Anita", "James", "Jean", "Donald", "Edith"];
const LAST = ["Lovelace", "Torvalds", "Hopper", "Turing", "Johnson", "Liskov", "Ritchie", "Perlman", "Berners-Lee", "Hamilton", "Thompson", "Allen", "Rossum", "Borg", "Gosling", "Bartik", "Knuth", "Clarke"];
const impl: ToolImplementation = computed((o) => {
  const count = Math.max(1, Math.min(100, Math.round(num(o, "count", 5))));
  const pick = <T,>(array: T[]) => array[crypto.getRandomValues(new Uint32Array(1))[0] % array.length];
  const names = Array.from({ length: count }, () => {
    const first = pick(FIRST); const last = pick(LAST);
    const username = `${first.toLowerCase()}.${last.toLowerCase()}${crypto.getRandomValues(new Uint32Array(1))[0] % 100}`;
    return { first, last, full: `${first} ${last}`, username };
  });
  return { count, names };
});
export default impl;
