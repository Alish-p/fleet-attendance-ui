function hasAnyDirtyFlag(entry) {
  if (entry === true) return true;
  if (Array.isArray(entry)) return entry.some(hasAnyDirtyFlag);
  if (entry && typeof entry === 'object') {
    return Object.values(entry).some(hasAnyDirtyFlag);
  }
  return false;
}

/**
 * Extract only fields marked dirty by React Hook Form from submitted values.
 * Handles nested objects (e.g. bankDetails) while preserving Date and File instances,
 * and avoids false positives on arrays of unchanged objects.
 */
export function getDirtyValues(dirtyFields, values) {
  if (!dirtyFields || typeof dirtyFields !== 'object') {
    return {};
  }

  return Object.entries(dirtyFields).reduce((acc, [key, isDirtyField]) => {
    const value = values?.[key];

    if (isDirtyField === true) {
      acc[key] = value;
    } else if (Array.isArray(isDirtyField)) {
      const defaultWasCleared = Array.isArray(value) && value.length === 0;
      if (hasAnyDirtyFlag(isDirtyField) || defaultWasCleared) {
        acc[key] = value;
      }
    } else if (
      isDirtyField &&
      typeof isDirtyField === 'object' &&
      value &&
      typeof value === 'object' &&
      !(value instanceof Date) &&
      !(value instanceof File)
    ) {
      const nestedDirty = getDirtyValues(isDirtyField, value);
      if (Object.keys(nestedDirty).length > 0) {
        acc[key] = nestedDirty;
      }
    }

    return acc;
  }, {});
}
