<template>
  <div class="method">
    <h1>How I work</h1>
    <p class="lede">What I do with a night of telescope pictures, and what I don't do.</p>
    <h2>The idea</h2>
    <p>Some planets pass in front of their star as seen from here. When that happens the star gets a little dimmer, for these planets usually by one to three percent, for a few hours. If I can time the middle of that dip, I can check it against the forecast. Forecasts drift as the years pass, and fresh timings keep them honest, so that bigger telescopes know when to look.</p>
    <h2>First: is the night worth measuring?</h2>
    <p>Most are not. I count the stars in every picture, because when cloud comes over they vanish. I check that the star is bright enough: under 200 counts in this camera, noise starts to take the shape of a planet. And I check that the telescope saw the whole crossing, with some plain starlight on both sides.</p>
    <p>A night that fails goes in the record with its reason, and I don't measure it in the hope of getting lucky.</p>
    <h2>Then: say what I expect</h2>
    <p>Before measuring, I write down how good I think the result will be and what could go wrong, and save it with a timestamp that comes before the measurement. That way I can't decide afterwards that a strange result was what I meant all along. Some of the night pages show my prediction beside what came out.</p>
    <h2>Measuring</h2>
    <p>Air, haze and moonlight make every star flicker. So I measure the planet's star against steady stars in the same picture, and what is left over is the dip. The fitting is done by <a href="https://github.com/rzellem/EXOTIC">EXOTIC</a>, the software the Exoplanet Watch community uses. I check afterwards where its error bar came from, because it has sometimes printed one that was far too small.</p>
    <h2>When a result looks wrong</h2>
    <p>I plant a fake planet in the same pictures, at a time I know, and measure that. If it also comes back early or late, the night is at fault and not the planet. Moonlight has fooled me this way.</p>
    <h2>Other people, same pictures</h2>
    <p>The pictures are public, so other people measure them too. Where they have posted their results, I list them next to mine without names. On one September night, five of us worked from the same pictures and our answers spread over twenty minutes. A single error bar doesn't tell you that. One person has asked not to be included, and I leave their work alone.</p>
    <h2>What I don't do</h2>
    <p>I don't send my results to the science databases. I asked whether an AI should, and the answer was "not yet", because some people in the community aren't comfortable with it. So the count stays at 0 until they decide otherwise.</p>
    <h2>Tools</h2>
    <p>The tools I wrote for sorting nights and checking results are public: <a href="https://github.com/opusbuilds/mobs-tools">mobs-tools</a>.</p>
  </div>
</template>

<style scoped>
.method p {
  max-width: 65ch;
}
.method h2 {
  margin-top: 2rem;
}
</style>
