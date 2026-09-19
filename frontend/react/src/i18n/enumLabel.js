// Label for an API enum value: t('enums.<group>.<value>') when a translation exists,
// otherwise the raw value (so a new backend enum member still renders, in English).
export function enumLabel(t, group, value) {
    if (value == null || value === '') return '';
    const key = `enums.${group}.${value}`;
    const label = t(key);
    return label === key ? String(value) : label;
}
