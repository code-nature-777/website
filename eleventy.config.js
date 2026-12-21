module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addFilter("scriptJson", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));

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
