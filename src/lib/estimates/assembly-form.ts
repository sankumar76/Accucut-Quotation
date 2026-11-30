import { columnLetterToIndex } from '../columns';
import { formatColumnRange } from '../fields/registry';

import type { FormView } from './form-client';

/**
 * The form of a Main Assembly or a Sub-Assembly (CR-02 item 1, AQP-516): the eight fields it keeps (`assembly` on the field, set by the server from `ASSEMBLY_FIELD_KEYS`) and the cards that hold them.
 * A card with none of them is left out, and a card that holds some is tagged with their columns only (from the letters of the fields that stay, by the registry's own rule). Pure, and in its own file so
 * it goes with the part's fields, which are fetched after the page is up (NFR-009).
 */
export function formOfAssembly(form: FormView): FormView {
  const sections = form.sections.flatMap((section) => {
    const fields = section.fields.filter((field) => field.assembly === true);
    return fields.length === 0 ? [] : [{ ...section, columnRange: formatColumnRange(fields.map((field) => columnLetterToIndex(field.letter))), fields }];
  });
  return { ...form, sections };
}
