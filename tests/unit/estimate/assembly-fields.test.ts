import { describe, expect, it } from 'vitest';

import { ASSEMBLY_FIELD_KEYS, assemblyFieldIds, createScopes } from '@/lib/estimate/assembly-fields';
import { isAssemblyBody, isAssemblyKind } from '@/lib/estimate/assembly-kind';
import { validateForCalculate } from '@/lib/estimate/calculate-check';
import { buildFormSections } from '@/lib/estimate/form-fields';
import { HIDDEN_NUMBER } from '@/lib/estimate/hidden-inputs';
import { NODE_KINDS } from '@/lib/estimate/node-kinds';
import { createCompletenessReader } from '@/lib/estimate/part-completeness';
import { formOfAssembly } from '@/lib/estimates/assembly-form';
import type { FormView } from '@/lib/estimates/form-client';
import type { ConfigDocument } from '@/lib/fields/schema';

import { completePartInputs, fieldIdOf } from '../../support/complete-part';
import { seedConfig } from '../../support/seed-config';

/**
 * CR-02 item 1 (AQP-516; assumptions A1, A1b): a Main Assembly and a Sub-Assembly keep eight fields: Sl. No, Part No., Part Model, Description, Material in Drawing, Material Considered, Treatment / Color and QTY
 * per Assy. The kind is turned into a scope of field IDs once (`createScopes`); the completeness rule and the check of Calculate take the scope and name no kind. Over the seed registry, with invented values.
 */

const document: ConfigDocument = seedConfig;
const EIGHT = ['sl-no', 'part-no', 'part-model', 'description', 'material-in-drawing', 'material-considered', 'treatment-color', 'qty-per-assy'];
const assemblyScope = createScopes(document).scopeOf({ nodeKind: 'SUB_ASSEMBLY' });

/** The stored inputs of a complete Part, cut to the eight fields: what an Assembly holds. */
const eightFieldInputs = (): Record<string, unknown> => {
  const kept = new Set(assemblyFieldIds(document));
  return Object.fromEntries(Object.entries(completePartInputs()).filter(([fieldId]) => kept.has(fieldId)));
};

describe('the eight fields an Assembly keeps', () => {
  it('are the eight of the customer, by key, and each is in the registry', () => {
    expect([...ASSEMBLY_FIELD_KEYS].sort()).toEqual([...EIGHT].sort());
    expect(assemblyFieldIds(document).size).toBe(8);
    for (const key of EIGHT) expect(assemblyFieldIds(document).has(fieldIdOf(key)), key).toBe(true);
  });

  it('give an Assembly (Main or Sub) a scope of the eight, and a Part and a Fastener none (every field)', () => {
    const { scopeOf } = createScopes(document);
    for (const nodeKind of NODE_KINDS) {
      const assembly = nodeKind === 'MAIN_ASSEMBLY' || nodeKind === 'SUB_ASSEMBLY';
      expect(isAssemblyKind(nodeKind)).toBe(assembly);
      expect(scopeOf({ nodeKind })).toEqual(assembly ? assemblyFieldIds(document) : null);
    }
    expect(isAssemblyKind(undefined)).toBe(false);
    expect(isAssemblyBody({ nodeKind: 'MAIN_ASSEMBLY' })).toBe(true);
    expect(isAssemblyBody({ nodeKind: 'PART' })).toBe(false);
    expect(isAssemblyBody(undefined)).toBe(false);
  });
});

describe('the form of an Assembly', () => {
  const sections = buildFormSections(document);
  const form: FormView = { sections: sections.map((section) => ({ ...section, fields: [...section.fields] })), lastSavedAt: null };

  it('marks exactly the eight fields', () => {
    expect(sections.flatMap((section) => section.fields).filter((field) => field.assembly === true).map((field) => field.id).sort()).toEqual([...assemblyFieldIds(document)].sort());
  });

  it('is the definition cut to the eight: no other field, no card with none, and the tag of the fields that stay', () => {
    const assembly = formOfAssembly(form);
    expect(assembly.sections.flatMap((section) => section.fields).map((field) => field.id).sort()).toEqual([...assemblyFieldIds(document)].sort());
    expect(assembly.sections.length).toBeLessThan(form.sections.length);
    // The tag of the card that holds Material in Drawing and Material Considered names those two columns only; the card of the whole form names more.
    const material = (view: FormView) => view.sections.find((section) => section.fields.some((field) => field.id === fieldIdOf('material-in-drawing')));
    expect(material(assembly)?.columnRange).toBe('E, F');
    expect(material(form)?.columnRange).not.toBe('E, F');
  });
});

describe('the completeness of an Assembly', () => {
  const completenessOf = createCompletenessReader(document);

  it('is COMPLETE on its eight fields alone, where a Part with the same inputs is not', () => {
    expect(completenessOf(eightFieldInputs(), assemblyScope)).toBe('COMPLETE');
    expect(completenessOf(eightFieldInputs())).not.toBe('COMPLETE');
  });

  it('is EMPTY when it holds a value only under a field it does not keep, and PARTIAL once it holds one of its own', () => {
    expect(completenessOf({ [fieldIdOf('length')]: '12.00' }, assemblyScope)).toBe('EMPTY');
    expect(completenessOf({ [fieldIdOf('length')]: '12.00', [fieldIdOf('part-no')]: 'INV-1' }, assemblyScope)).toBe('PARTIAL');
  });
});

describe('Calculate over an Assembly (A1, A1b): the check takes a scope, and the calculation is not touched', () => {
  const id = '00000000-0000-4000-8000-0000000000b1';

  it('passes an Assembly with its eight fields, and blocks the same row as a Part for the fields it does not keep', () => {
    expect(validateForCalculate([{ id, slNo: '1', inputs: eightFieldInputs(), scope: assemblyScope }], document).ok).toBe(true);
    expect(validateForCalculate([{ id, slNo: '1', inputs: eightFieldInputs() }], document).ok).toBe(false);
  });

  it('still needs the eight: an Assembly with no Description is blocked, naming it', () => {
    const inputs = Object.fromEntries(Object.entries(eightFieldInputs()).filter(([fieldId]) => fieldId !== fieldIdOf('description')));
    const check = validateForCalculate([{ id, slNo: '1', inputs, scope: assemblyScope }], document);
    expect(check.ok).toBe(false);
    expect(check.parts.flatMap((blockedPart) => ('fields' in blockedPart ? blockedPart.fields.map((field) => field.fieldId) : []))).toEqual([fieldIdOf('description')]);
  });

  it('reads every number it does not keep as 0, whatever is stored under it, and its flags as 0; the count stays', () => {
    const stored = { ...eightFieldInputs(), [fieldIdOf('length')]: '999.00', [fieldIdOf('weld')]: '7.00', [fieldIdOf('hot-dip-galvanizing')]: '1' };
    const check = validateForCalculate([{ id, slNo: '1', inputs: stored, scope: assemblyScope }], document);
    if (!check.ok) throw new Error('The check blocked.');
    const numbers = check.parts[0]?.numbers ?? {};
    expect(numbers[fieldIdOf('length')]).toBe(HIDDEN_NUMBER);
    expect(numbers[fieldIdOf('weld')]).toBe(HIDDEN_NUMBER);
    expect(numbers[fieldIdOf('hot-dip-galvanizing')]).not.toBe('1');
    expect(numbers[fieldIdOf('qty-per-assy')]).toBe(completePartInputs()[fieldIdOf('qty-per-assy')]);
    // The same stored row as a Part keeps its typed length.
    const asPart = validateForCalculate([{ id, slNo: '1', inputs: { ...completePartInputs(), [fieldIdOf('length')]: '999.00' } }], document);
    if (!asPart.ok) throw new Error('The check blocked.');
    expect(asPart.parts[0]?.numbers[fieldIdOf('length')]).toBe('999.00');
  });

  it('keeps the words of the eight and no other word, so a stored Remarks is not carried into the row', () => {
    const stored = { ...eightFieldInputs(), [fieldIdOf('remarks')]: 'Invented remark.' };
    const check = validateForCalculate([{ id, slNo: '1', inputs: stored, scope: assemblyScope }], document);
    if (!check.ok) throw new Error('The check blocked.');
    expect(Object.keys(check.parts[0]?.texts ?? {})).not.toContain(fieldIdOf('remarks'));
    expect(check.parts[0]?.texts[fieldIdOf('part-no')]).toBeDefined();
  });
});
