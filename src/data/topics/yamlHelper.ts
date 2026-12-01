import type { K8sYamlField, K8sYamlSection } from '../../types/k8s';

export interface YamlBlockSpec {
  id: string;
  name: string;
  summary: string;
  entries: Array<{
    field: string;
    value: string;
    description?: string;
    lines: string[];
  }>;
}

export function buildYamlWithSections(blocks: YamlBlockSpec[]): {
  yaml: string;
  sections: K8sYamlSection[];
} {
  const allLines: string[] = [];
  const sections: K8sYamlSection[] = [];

  for (const blk of blocks) {
    const secStart = allLines.length + 1;
    const fields: K8sYamlField[] = [];
    for (const entry of blk.entries) {
      const fStart = allLines.length + 1;
      for (const ln of entry.lines) {
        allLines.push(ln);
      }
      const fEnd = allLines.length;
      fields.push({
        name: entry.field,
        value: entry.value,
        description: entry.description,
        lineStart: fStart,
        lineEnd: fEnd,
      });
    }
    const secEnd = allLines.length;
    sections.push({
      id: blk.id,
      name: blk.name,
      summary: blk.summary,
      lineStart: secStart,
      lineEnd: secEnd,
      fields,
    });
  }

  return {
    yaml: allLines.join('\n'),
    sections,
  };
}
