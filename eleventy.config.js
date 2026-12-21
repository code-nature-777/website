module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addFilter("scriptJson", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));

  eleventyConfig.addCollection("canonicalPages", (collection) =>
    collection.getAll().filter(({ data }) => data.canonicalPath && data.lang && data.homePath)
  );
  eleventyConfig.addFilter("pageAlternates", (pages, canonicalPath, homePath) => {
    const relativePath = canonicalPath.slice(homePath.length);
    return pages.filter(({ data }) => data.canonicalPath === data.homePath + relativePath);
  });

  for (const file of ["CNAME", "app-ads.txt", "robots.txt", "contact.html", "kontakt.html"]) {
    eleventyConfig.addPassthroughCopy(file);
  }

  return {
    dir: {
      input: "src",
      output: "_site"
    }
  };
};
