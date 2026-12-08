import { createContext } from 'react';

/**
 * True while the form a submit button is in has been drawn by the server and React has not yet hydrated it (DEF-205, AQP-572, DL-663): the submit button is then drawn
 * disabled, in the server's HTML too, so a press made before the page is interactive sends nothing. `GuardedForm` provides it; `SubmitButton` reads it. Outside a form it is false.
 */
export const FormHeldContext = createContext(false);
