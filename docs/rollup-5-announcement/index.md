---
title: Rollup 5 Announcement
---

# <img src="/rollup-5.svg" alt="" class="heading-icon" /> {{ $frontmatter.title }}

I am honored to announce that more than three years after version 4, we finally released Rollup 5! This is also one of the biggest releases we ever had, with a terrifying long [changelog](https://github.com/rollup/rollup/blob/master/CHANGELOG.md#500) and an equally long [migration guide](../migration/index.md) to go along with it.

### The Pain of Getting Import Attributes Right

We did everything we could to ensure that most setups will "just work" after the update, though. Which is one of the reasons why it took so long to get it right. The feature that required the most work here was the change to allow import attributes to become part of the module identity. Originally, this was introduced in ECMAScript as import assertions (`import foo assert {"type": "json"}`), and in the original specification, you could only ever use one type of assertion to load a module. For a bundler like Rollup that internally identifies modules by their filenames, this was an easy rule to implement.

However, at one point someone decided that it would be so much cooler if you could use _different_ attributes for the _same_ module. And apparently this person was so persuasive that the whole specification was reworked, even [renamed](https://github.com/tc39/proposal-import-attributes). But this did not answer at all [the question](https://github.com/rollup/rollup/issues/5694) of how a bundler with a big plugin ecosystem behind it should actually handle it without alienating everyone.

In the end, our solution was for the vast majority of builds that do not use import attributes to not change anything at all, neither in config nor in plugins. But if an import _does_ use attributes, there is now a `rawId`, which is usually the filename, and a unique `id`, which has something like `?attributes=%7B%22type%22%3A%22json%22%7D` appended to it. To avoid collisions with existing setups as much as possible, this is only recognized as import attributes if it is the last part of the id and the right-hand side is the canonical URI-encoded JSON representation of an object with string values and sorted keys.

### This Is Nice, but Where Is the Cool Stuff?

So is this now the release that makes everything 100x faster?

I fear not.

Actually, Rollup will probably not be noticeably faster at all. But in a time when everyone and their dog reimplement everything in Rust with their agents to achieve ludicrous benchmark scores, this is not a totally insane question to ask. A daily growing list of (possibly badly maintained and, by human standards, maybe unmaintainable) vibe-coded miracles speak a clear language. But we left the age of human standards.

As I see it, the most important breaking change is easy to overlook: It is the fact that Rollup will no longer accept arbitrary ASTs from plugins. Because behind the scenes, Rollup now serializes all syntax trees to its own binary format that can freely be passed around between JavaScript and native code. And that will now unlock moving many things to native code without any further breaking change.

Really owning our own AST also makes things so much nicer on the inside: We now have exact AST types everywhere with proper type narrowing support. And we have [crazy new plugin APIs](../plugin-development/index.md#this-parseandwalk) that allow you to parse code in a different thread to binary format, but never actually reify the full AST in JavaScript. Instead, you can walk only the nodes that interest you, which will then lazily be converted from binary as you explore. This is still slower if you actually need the entire AST, so we keep [`this.parse`](../plugin-development/index.md#this-parse) (which now receives an option to parse partially off-thread), but much faster if you are just interested in e.g. function declarations or imports.

### Exposing the Bundled `magic-string`

The new APIs also enable some nice improvements. First you have to understand that [`magic-string`](https://github.com/rich-harris/magic-string) is a library that is used by many plugins as well as Rollup itself to do surgical code transformations with correct sourcemaps. However in order to get useful sourcemaps, plugins need to encode which locations are relevant, which was usually circumvented by declaring all locations as relevant, which again caused huge intermediate sourcemaps.

To solve this issue and to allow plugins to remove this dependency, we are now adding a new `codeEditor` option to [`this.parse`](../plugin-development/index.md#this-parse) and [`this.parseAndWalk`](../plugin-development/index.md#this-parseandwalk). This will provide you with a pre-created magic-string instance that already has the correct source locations preloaded for a small performance boost.

And for standalone code transformations, you can use [`this.createCodeEditor`](../plugin-development/index.md#this-createcodeeditor), which uses magic-string's word boundary approximation to achieve the same effect.

### Sourcemap Scopes

While the above might not sound as interesting by itself, this unlocks support for the new [scopes proposal for sourcemaps](https://tc39.es/ecma426/branch/proposal-scopes). The goal is for debuggers to get better information about the original scopes when stepping through code, especially when scopes are merged, removed or added during bundling.

The problem here is that the first `load` or `transform` sourcemap needs to contain the correct scope information for this to work. This is now fully encapsulated in [`this.parse`](../plugin-development/index.md#this-parse) and [`this.parseAndWalk`](../plugin-development/index.md#this-parseandwalk) without any necessary change by plugin authors: If there is no previous sourcemap in the chain for a `transform` hook, then scope information will automatically be added unless the plugin explicitly opts out.

I hope this specification will not go through any big further revisions, but it feels good for once to be pioneering things again.

There is much more in this release, so why not head over to the [changelog](https://github.com/rollup/rollup/blob/master/CHANGELOG.md#500) and the [migration guide](../migration/index.md) and take a look!

### Closing Thoughts

Here is another question one might ask: Now that Vite has replaced Rollup as its backend, what is the point of putting in all this effort?

Having mostly reached the fifth stage of grief over this, I can really say it helped me to come back to the starting point of my wild journey with Rollup. A journey that started over 9 years ago with some wild pull requests of mine. That Rich Harris, after ghosting me for some time, then told me to “merge myself”, and that is how you can become maintainer.

I am not sure that I am a good maintainer. I try to be an okay maintainer. But to be honest, I hate maintainering. But I love to do wild stuff that people might actually care about, and if that is the price, so be it. So no longer having to care for Vite also means more freedom to focus on the wild ideas. Or so one might think.

Being a maintainer, there are many nice people I came into contact with over time. In the last year, it was mostly their bots, though, that opened PRs with Rollup. A lot of PRs. So many actually that I would blame AI for being a major delaying factor here as all this stuff needs to be reviewed. And rest assured, there are also bots on my end spinning up and finding any flimsy oversight that the bots on the other end might have come up with. So forgive me if my review comments may sometimes sound like sloppy machine-speak, but I have load-bearing evidence that your solution that produces byte-identical output wedged my own progress to finalize this release.

But I guess I should not complain. Sourcemap scopes are itself a feature entirely implemented by my agents. Maybe this is the way things are these days. Not to mention the growing list of things that are now being reported as vulnerabilities. At this point, please don’t be shocked that it is inherently unsafe to run Rollup with untrusted input. Or untrusted config. Or parts of a config. It might crash! Hard! It might do stuff on your system! I am doing my best to fix the worst issues, but this is a bundler, not a web server. I thought this was clear, but I had to actually [spell it out](../security/index.md) in the guidelines because I cannot and will not compromise the user experience of 99% of my users because you found an edge case when someone cannot directly run code on your system, but oh, for some reason they can control file name patterns, or some obscure other config option.

So I still hope Rollup will keep playing its part in the future. I have big ideas where to go next, but I will not write about it here not to jinx it. You will see things when they are ready.

Yours truly, _Lukas Taegert-Atkinson_

(who actually wrote this himself, because I think you will not care for how my agents feel about this)
