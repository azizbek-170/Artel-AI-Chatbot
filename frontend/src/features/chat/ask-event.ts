export const ASK_EVENT = "artel:ask";

export function askAbout(question: string) {
  window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: question }));
}
