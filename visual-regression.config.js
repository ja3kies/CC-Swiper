module.exports = {
  siteDir: '.',
  internalHosts: ['ja3kies.github.io'],
  viewports: [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 834, height: 1112 },
    { name: 'mobile', width: 390, height: 844 },
  ],
  maskSelectors: ['time[datetime]'],
  diffThresholdPct: 0.2,
  minBaselinePages: 20,
  ignorePaths: ['/404.html', '/404/'],
  defaultBranch: 'main',
  baselineName: 'visual-baseline',
  provider: 'auto',
};
