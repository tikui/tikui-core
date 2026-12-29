const getIframe = <K extends keyof HTMLElementTagNameMap, S>(selector: K) =>
  cy
    .get(selector)
    .its('0.contentDocument.body').should('not.be.empty')
    .then(cy.wrap)

describe('Tikui', () => {
  beforeEach(() => cy.visit('http://localhost:3005'));


  it('Should have documentation style', () => {
    cy.get('link').should('have.attr', 'href', 'documentation/style.css');
  });

  describe('Component', () => {
    it('Should be shown', () => {
      getIframe('iframe').find('.tikui-core-component').should('have.text', 'Component');
      cy.contains('<div class="tikui-core-component">Component</div>');
      cy.contains(".tikui-core-component Component");
    });
  });

  describe('TSX component', () => {
    const shouldShowTsxComponent = () => {
      getIframe('iframe[src$="tsx-component.render.html"]' as 'iframe').find('.tikui-core-tsx-component.-main').should('have.text', 'TSX component');
      cy.contains('<div class="tikui-core-tsx-component -main">TSX component</div>');
      cy.contains('.tikui-core-tsx-component.-main TSX component');
    };

    it('Should be shown in a Pug page', shouldShowTsxComponent);

    it('Should be shown in a TSX page', () => {
      cy.visit('http://localhost:3005/tsx.html');

      shouldShowTsxComponent();
    });

    it('Should be shown in a TSX page of the same folder', () => {
      cy.visit('http://localhost:3005/tsx-component/');

      shouldShowTsxComponent();
    });

    it('Should be shown by a module of another folder', () => {
      cy.visit('http://localhost:3005/tsx-module.html');

      shouldShowTsxComponent();
    });
  });
})
