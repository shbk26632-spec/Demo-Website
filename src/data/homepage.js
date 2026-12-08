export const services = [
  {
    number: '01',
    title: 'Web test automation',
    text: 'Reliable end-to-end coverage for the journeys your customers use every day.',
    tools: 'PLAYWRIGHT · CYPRESS',
  },
  {
    number: '02',
    title: 'API testing',
    text: 'Catch contract, integration, and data issues before they reach production.',
    tools: 'REST · GRAPHQL · POSTMAN',
  },
  {
    number: '03',
    title: 'Cross-browser quality',
    text: 'Check your product across browsers, devices, and responsive breakpoints.',
    tools: 'CHROMIUM · FIREFOX · WEBKIT',
  },
  {
    number: '04',
    title: 'CI/CD quality gates',
    text: 'Put useful, fast-running checks into your delivery pipeline and pull requests.',
    tools: 'GITHUB ACTIONS · CI',
  },
]

export const testingTools = [
  'PLAYWRIGHT',
  'CYPRESS',
  'SELENIUM',
  'JAVASCRIPT',
  'TYPESCRIPT',
  'API TESTING',
  'GITHUB ACTIONS',
]

export const frameworks = [
  {
    number: '01',
    name: 'Playwright',
    category: 'WEB END-TO-END',
    group: 'Web',
    description: 'Automate complete browser journeys across Chromium, Firefox, and WebKit, with parallel runs and detailed reports.',
    link: 'https://playwright.dev/docs/intro',
    linkLabel: 'Playwright docs',
  },
  {
    number: '02',
    name: 'Cypress',
    category: 'WEB & COMPONENT',
    group: 'Web',
    description: 'Test web application flows and UI components in a real browser with interactive debugging.',
    link: 'https://docs.cypress.io/app/core-concepts/testing-types',
    linkLabel: 'Cypress docs',
  },
  {
    number: '03',
    name: 'Appium',
    category: 'MOBILE APP UI',
    group: 'Mobile',
    description: 'Automate user flows in native, hybrid, and mobile web apps on Android and iOS.',
    link: 'https://appium.io/docs/en/latest/',
    linkLabel: 'Appium docs',
  },
  {
    number: '04',
    name: 'Selenium',
    category: 'BROWSER AUTOMATION',
    group: 'Web',
    description: 'Use the WebDriver ecosystem for browser automation across established web stacks.',
    link: 'https://www.selenium.dev/documentation/overview/',
    linkLabel: 'Selenium docs',
  },
  {
    number: '05',
    name: 'API testing',
    category: 'SERVICE & INTEGRATION',
    group: 'API',
    description: 'Check API behavior directly and set up or verify application state around UI tests.',
    link: 'https://playwright.dev/docs/api-testing',
    linkLabel: 'API testing docs',
  },
]

export const caseStudyTerms = /qa|quality|test|automation|playwright|cypress|selenium|api/i

export const isQaProject = (project) =>
  caseStudyTerms.test(`${project.type || ''} ${project.title || ''} ${project.description || ''}`)
