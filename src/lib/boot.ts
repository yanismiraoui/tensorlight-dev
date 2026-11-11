// True from the first render until the app's first effects have run. The page
// arrives prerendered, so anything already on screen at that point must not
// fade in again: that would hide text the reader has already started on.
let booting = typeof window !== 'undefined'

export const isBooting = () => booting
export const endBoot = () => {
  booting = false
}
