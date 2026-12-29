// Utilities for handling parameters
import type { ArgTypes, Parameters, StrictArgTypes } from 'storybook/internal/types';

import { mapValues } from 'es-toolkit/object';
import { isPlainObject } from 'es-toolkit/predicate';

/**
 * Safely combine parameters recursively. Only copy objects when needed. Algorithm = always
 * overwrite the existing value UNLESS both values are plain objects. In this case flag the key as
 * "special" and handle it with a heuristic.
 */
export const combineParameters = (...parameterSets: (Parameters | undefined)[]) => {
  const mergeKeys: Record<string, boolean> = {};
  const definedParametersSets = parameterSets.filter(Boolean) as Parameters[];
  const combined = definedParametersSets.reduce((acc, parameters) => {
    Object.entries(parameters).forEach(([key, value]) => {
      const existing = acc[key];
      if (Array.isArray(value) || typeof existing === 'undefined') {
        acc[key] = value;
      } else if (isPlainObject(value) && isPlainObject(existing)) {
        // do nothing, we'll handle this later
        mergeKeys[key] = true;
      } else if (typeof value !== 'undefined') {
        acc[key] = value;
      }
    });
    return acc;
  }, {} as Parameters);

  Object.keys(mergeKeys).forEach((key) => {
    const mergeValues = definedParametersSets
      .filter(Boolean)
      .map((p) => p[key])
      .filter((value) => typeof value !== 'undefined');
    if (mergeValues.every((value) => isPlainObject(value))) {
      combined[key] = combineParameters(...mergeValues);
    } else {
      combined[key] = mergeValues[mergeValues.length - 1];
    }
  });

  return combined;
};

/**
 * Combine argTypes recursively, like parameters, but let the last `if` replace the earlier ones: the
 * keys of two conditions together are not a valid condition.
 */
export const combineArgTypes = (...argTypesSets: (Partial<ArgTypes> | undefined)[]) =>
  mapValues(combineParameters(...argTypesSets) as StrictArgTypes, (argType, name) =>
    argType?.if
      ? { ...argType, if: argTypesSets.findLast((argTypes) => argTypes?.[name]?.if)?.[name]?.if }
      : argType
  );
