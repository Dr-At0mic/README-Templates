// Template registry. Each entry exposes render(profile) → { markdown, assets }, `tags` and
// `hero(profile, theme)` for the gallery, plus optional `fields` (template-specific inputs),
// `animated` (shows the Replay control), `usesPortrait` (draws the avatar, so auto-refresh saves its grid), `dedication` ({ text, url }, shown on its gallery card) and
// `sponsorPage`, the template's themed GitHub Sponsors page (see renderSponsorsPage). A template with
// `kind: 'repo'` writes a project repo's README instead of the profile's (see lib/project.js).
import { adhd } from './adhd';
import { annual } from './annual';
import { bento } from './bento';
import { blockparty } from './blockparty';
import { breakdown } from './breakdown';
import { burrow } from './burrow';
import { departures } from './departures';
import { dollhouse } from './dollhouse';
import { familiar } from './familiar';
import { fathom } from './fathom';
import { intaglio } from './intaglio';
import { islet } from './islet';
import { liftoff } from './liftoff';
import { phosphor } from './phosphor';
import { pulsar } from './pulsar';
import { currentId } from './renamed';
import { shonen } from './shonen';
import { singularity } from './singularity';
import { swiss } from './swiss';
import { ticker } from './ticker';

export const TEMPLATES = [pulsar, phosphor, islet, familiar, bento, liftoff, shonen, singularity, dollhouse, adhd, fathom, breakdown, burrow, blockparty, annual, ticker, intaglio, departures, swiss];
export const DEFAULT_TEMPLATE = pulsar;
export const findTemplate = (id) => TEMPLATES.find((t) => t.id === currentId(id)) || DEFAULT_TEMPLATE;
