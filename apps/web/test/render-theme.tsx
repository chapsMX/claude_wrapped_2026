// Renders the pack (front and back) and both share cards with the active theme and
// prints the markup. Used by theme.test.ts with NEXT_PUBLIC_THEME=claro / oscuro.
import { renderToStaticMarkup } from 'react-dom/server';
import { emptyAggregate, deriveStats } from '@cwrapped/core';
import { PackBack, PackFront } from '../components/Packaging';
import { StoryCard, XCard } from '../components/ShareCard';

const agg = emptyAggregate(2026, 'America/Mexico_City', 'claude-ai');
agg.daily[10] = 12;
agg.chats = 3;
const stats = deriveStats(agg);
process.stdout.write(
  renderToStaticMarkup(
    <>
      <PackFront stats={stats} handle="chaps" edition={1} />
      <PackBack stats={stats} handle="chaps" edition={1} />
      <XCard stats={stats} handle="chaps" />
      <StoryCard stats={stats} handle="chaps" />
    </>,
  ),
);
