function validateTrainRelations(relations) {
  const normalize = value => value.normalize('NFKC').trim().toUpperCase();
  const splitRefs = value => value.normalize('NFKC').split(/[;\/]/).map(normalize).filter(Boolean);
  const relationsByRef = new Map();
  for (const { id, tags } of relations) {
    for (const ref of splitRefs(tags.ref ?? '')) {
      if (!relationsByRef.has(ref)) relationsByRef.set(ref, new Set());
      relationsByRef.get(ref).add(id);
    }
  }

  const trainNumber = '[\\p{L}]*[0-9]+[\\p{L}]*';
  const numberList = `${trainNumber}(?:\\s*[;/]\\s*${trainNumber})*`;
  const namePrefix = new RegExp(`^\\s*(${numberList})\\s*:\\s*(.+)$`, 'u');
  const nameSeparator = new RegExp(`\\s+/\\s+(?=${numberList}\\s*:)`, 'u');
  const endpointSeparator = /\s*(?:-+>|→|⇒|—|–)\s*|\s+-\s+/;
  const stationAliases = value => (value ?? '').normalize('NFKC')
    .split(/\s+\/\s+|;/).map(alias => alias.trim()).filter(Boolean);

  return relations.map(({ id, tags, ...relation }) => {
    const issues = [];
    const refs = new Set(splitRefs(tags.ref ?? ''));
    for (const ref of refs) {
      const otherIds = [...relationsByRef.get(ref)].filter(otherId => otherId !== id);
      if (otherIds.length) {
        issues.push({ type: 'duplicate', key: 'ref', text: `ref 重复（${ref}），另见 OSM 关系 ${otherIds.join('、')}` });
      }
    }

    const nameRefs = new Set();
    const names = (tags.name ?? '').normalize('NFKC').split(nameSeparator);
    for (const name of names) {
      const match = namePrefix.exec(name);
      if (match) {
        for (const ref of splitRefs(match[1])) nameRefs.add(ref);
      }
    }

    const localized = Object.entries(tags).filter(([key]) =>
      /^(?:name|from|to):[a-z]{2,3}(?:-[a-z0-9]+)*$/i.test(key));
    const multilingual = names.length > 1
      || stationAliases(tags.from).length > 1 || stationAliases(tags.to).length > 1
      || localized.some(([key]) => /^(?:from|to):/.test(key));
    const endpointNames = multilingual
      ? names.concat(localized.filter(([key]) => key.startsWith('name:')).map(([, value]) => value.normalize('NFKC')))
      : names;
    const endpoints = endpointNames.map(name => (namePrefix.exec(name)?.[2] ?? name).split(endpointSeparator))
      .filter(pair => pair.length === 2 && pair.every(value => value.trim()));

    // Compare each end separately so a matching translation can confirm that station.
    for (const [index, key, label] of [[0, 'from', '始发站'], [1, 'to', '终到站']]) {
      const namesAtEnd = [...new Set(endpoints.flatMap(pair => stationAliases(pair[index])))];
      const stationTags = [tags[key], ...localized.filter(([tag]) => tag.startsWith(`${key}:`)).map(([, value]) => value)];
      const aliases = new Set(stationTags.flatMap(stationAliases).map(normalize));
      if (namesAtEnd.length && aliases.size && !namesAtEnd.some(name => aliases.has(normalize(name)))) {
        issues.push({ type: 'endpoints', key, text: `${label}不符（name：${namesAtEnd.join(' / ')}，${key}：${tags[key] || stationTags.filter(Boolean).join(' / ')}）` });
      }
    }
    if (nameRefs.size && refs.size && (refs.size !== nameRefs.size || [...nameRefs].some(ref => !refs.has(ref)))) {
      issues.push({ type: 'number', key: 'name', text: `车次编号不符（name：${[...nameRefs].join(' / ')}，ref：${tags.ref}）` });
    }

    return { id, tags, ...relation, issues };
  });
}
