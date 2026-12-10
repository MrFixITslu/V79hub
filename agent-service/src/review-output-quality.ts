// Reject self-referential drafting instructions in specialist output.
// This is a narrow quality gate, additional to the existing safety validator.
export function containsDraftingInstruction(steps:readonly string[]) {
 return steps.some(step=>/\b(?:prepare|provide|return|write|generate) (?:one to (?:three|five) |a |some )?(?:short |bounded |concise )?(?:review suggestions?|review advice|review steps?)\b|\b(?:return only json|match(?:ing)? (?:the )?(?:json )?schema|formatting instructions)\b/i.test(step));
}
