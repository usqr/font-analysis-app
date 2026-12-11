// Example links for the Library intro. They find font ids by family name,
// because a rebuild of the font database gives the fonts new ids.
import type { StoredFontMeta } from '../types';
import { compareParam } from './compareEntries';

export interface ExampleLink {
  label: string;
  to: string;
}

type FontRef = Pick<StoredFontMeta, 'id' | 'familyName' | 'subfamilyName'>;

/** The id of the upright file of a family, or undefined if the library does not have the family. */
export function uprightId(fonts: FontRef[], family: string): string | undefined {
  const files = fonts.filter((f) => f.familyName === family);
  return (files.find((f) => !/italic|oblique/i.test(f.subfamilyName)) ?? files[0])?.id;
}

/** The example links whose families are in the library. A missing family gives no link. */
export function exampleLinks(fonts: FontRef[]): ExampleLink[] {
  const id = (family: string) => uprightId(fonts, family);
  const fraunces = id('Fraunces');
  const inter = id('Inter');
  const roboto = id('Roboto');
  const slab = id('Roboto Slab');
  const links: (ExampleLink | false)[] = [
    !!fraunces && { label: 'Analyze Fraunces', to: `/analyze/${fraunces}` },
    !!(inter && roboto) && { label: 'Compare Inter and Roboto', to: `/compare?ids=${compareParam([{ fontId: inter }, { fontId: roboto }])}` },
    !!slab && {
      label: 'Compare two weights of Roboto Slab',
      to: `/compare?ids=${compareParam([{ fontId: slab, axes: { wght: 300 } }, { fontId: slab, axes: { wght: 800 } }])}`,
    },
  ];
  return links.filter((l): l is ExampleLink => !!l);
}
