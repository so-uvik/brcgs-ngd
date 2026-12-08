interface HomePageRow {
  // The page's homepageId; the title link opens edit/<id>.
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly roles: string;
}

export default HomePageRow;
