export const findElement = <Found extends Element>(selector: string): Found => {
  const element = document.querySelector<Found>(selector);

  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }

  return element;
};
