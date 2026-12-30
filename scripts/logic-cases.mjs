// Independent answers to the five Run 1 reasoning prompts. The browser driver
// never sends these values to a submission.
function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap((value) =>
    permutations(items.filter((item) => item !== value)).map((rest) => [
      value,
      ...rest,
    ]),
  );
}

export function seating() {
  const all = permutations(["Ana", "Ben", "Cy", "Dev", "Eli"]);
  const clues = [
    (row) => row[0] === "Cy" || row[4] === "Cy",
    (row) => row.indexOf("Dev") + 1 === row.indexOf("Cy"),
    (row) => row.indexOf("Ana") + 1 === row.indexOf("Ben"),
    (row) => row[0] !== "Eli" && row[4] !== "Eli",
  ];
  return {
    tried: all.length,
    full: all.filter((row) => clues.every((clue) => clue(row))),
    relaxed: all.filter((row) => clues.slice(0, 3).every((clue) => clue(row))),
  };
}

export function wrongWitnesses(train) {
  const bell = 10 * 60 + 12;
  const claims = {
    Ira: train + 3 === bell,
    Jo: train === 609,
    Kit: train > bell,
  };
  return Object.keys(claims).filter((name) => !claims[name]);
}

export function timeline(
  end = 21 * 60 + 40,
  act = 45,
  interval = 20,
  lead = 35,
  overlap = 10,
) {
  const second = end - act;
  const intermission = second - interval;
  const curtain = intermission - act;
  const doors = curtain - lead;
  return {
    doors,
    rehearsalEnd: doors + overlap,
    curtain,
    intermission,
    second,
    end,
  };
}

export function truthTable() {
  const rows = [];
  for (const p of [false, true])
    for (const q of [false, true]) {
      const claims = [p, !q, !p || q, p || q];
      const truth = claims.map((yes, i) => (yes ? "ABCD"[i] : "")).join("");
      rows.push({ assignment: Number(p).toString() + Number(q), truth });
    }
  const sets = [];
  for (let mask = 0; mask < 16; mask++) {
    const subset = [..."ABCD"].filter((_, i) => mask & (1 << i));
    const witnesses = rows
      .filter(({ truth }) => subset.every((s) => truth.includes(s)))
      .map((r) => r.assignment);
    sets.push({ subset: subset.join(""), witnesses });
  }
  const possible = sets.filter((s) => s.witnesses.length);
  const largest = Math.max(...possible.map((s) => s.subset.length));
  return {
    rows,
    sets,
    maxima: possible.filter((s) => s.subset.length === largest),
  };
}

export function classifiers() {
  const domain = Array.from({ length: 12 }, (_, i) => i + 1);
  const yes = [3, 5, 7, 11];
  const odd = (x) => x % 2 !== 0;
  const prime = (x) =>
    x >= 2 && !domain.some((d) => 1 < d && d < x && x % d === 0);
  const rules = {
    odd,
    prime,
    oddPrime: (x) => odd(x) && prime(x),
    nonMultiple: (x) => x % 3 !== 0,
  };
  return Object.fromEntries(
    Object.entries(rules).map(([name, test]) => [
      name,
      {
        positives: domain.filter(test),
        errors: domain.filter((x) => test(x) !== yes.includes(x)),
      },
    ]),
  );
}
