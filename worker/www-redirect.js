// Tiny Worker bound to www.tensorlight.dev/* that permanently redirects to the
// apex domain, keeping the path and query. Kept separate from the main Worker
// so ordinary page and asset requests never invoke a script.

export default {
  fetch(request) {
    const url = new URL(request.url)
    url.hostname = 'tensorlight.dev'
    url.protocol = 'https:'
    return Response.redirect(url.toString(), 301)
  },
}
