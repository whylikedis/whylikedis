// The claim is what the child heard, not what we say. A tab or a search result shows the title
// alone, so the claim goes in quotes after "Heard:" and never stands bare as if we asserted it.
export const answerTabTitle = (claim: string): string => `Heard: “${claim}”`;
