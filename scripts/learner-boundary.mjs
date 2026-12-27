export async function checkLearners([first, second], select) {
  if (!first || !second || first === second)
    throw Error("Two distinct learner identities required");
  const missing = [];
  for (const [table, column] of [
    ["profiles", "id"],
    ["notes", "student"],
    ["progress", "student"],
    ["submissions", "student"],
    ["preferences", "owner"],
    ["notifications", "recipient"],
  ]) {
    for (const [i, owner] of [first, second].entries()) {
      const own = await select(i, table, column, owner);
      if (!Array.isArray(own) || own.some((row) => row[column] !== owner))
        throw Error("Unexpected owner in " + table);
      if (
        table === "profiles" &&
        (own.length !== 1 ||
          own[0].role !== "student" ||
          own[0].suspended !== false)
      )
        throw Error("Expected an active learner profile");
      const other = await select(1 - i, table, column, owner);
      if (!Array.isArray(other) || other.length !== 0)
        throw Error("Unexpected cross-account visibility in " + table);
      if (!own.length) missing.push(table + " learner " + (i + 1));
    }
  }
  if (missing.length)
    throw Error(
      "Inconclusive. Missing owner records for " + missing.join(", "),
    );
}
