import alias from '@rollup/plugin-alias';
import { transformerTwoslash } from '@shikijs/vitepress-twoslash';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitepress';
import { moduleAliases } from '../../build-plugins/aliases';
import replaceBrowserModules from '../../build-plugins/replace-browser-modules';
import type { ShikiTransformer } from '../../node_modules/vitepress/node_modules/@shikijs/types/dist/index';
import '../declarations.d';
import { examplesPlugin } from './create-examples';
import { renderMermaidGraphsPlugin } from './mermaid';
import { replacePathPicomatch } from './replace-path-picomatch';
import { transposeTables } from './transpose-tables';
import { buildEnd, callback, transformPageData } from './verify-anchors';

export default defineConfig({
	buildEnd,
	description: 'compile JS code',
	head: [
		['link', { href: '/favicon.png', rel: 'icon', type: 'image/png' }],
		['link', { href: '/favicon.png', rel: 'apple-touch-icon', sizes: '128x128' }],
		['link', { href: '/manifest.json', rel: 'manifest' }],
		['meta', { content: '#333333', name: 'theme-color' }],
		['meta', { content: 'yes', name: 'mobile-web-app-capable' }],
		['meta', { content: 'default', name: 'apple-mobile-web-app-status-bar-style' }],
		['meta', { content: 'summary_large_image', name: 'twitter:card' }],
		['meta', { content: '@rollupjs', name: 'twitter:site' }],
		['meta', { content: '@rollupjs', name: 'twitter:creator' }],
		['meta', { content: 'Rollup', name: 'twitter:title' }],
		['meta', { content: 'The JavaScript module bundler', name: 'twitter:description' }],
		['meta', { content: 'https://rollupjs.org/twitter-card.jpg', name: 'twitter:image' }]
	],
	locales: {
		root: { label: 'English' },
		zh: { label: '简体中文', link: 'https://cn.rollupjs.org' }
	},
	markdown: {
		anchor: {
			callback,
			level: 2
		},
		codeTransformers: [
			transformerTwoslash({
				langs: [
					// defaults
					'ts',
					'tsx',
					'js',
					'jsx',
					'json',
					'vue',
					// custom
					'javascript',
					'typescript'
				],
				twoslashOptions: {
					compilerOptions: {
						moduleResolution: 100, // bundler
						// Rollup uses an import assertion in the JavaScript part of the
						// code for the package.json file. This triggers a bug in the
						// TypeScript handling of Twoslash, which by default tries to
						// include not only d.ts files but also any JavaScript files in the
						// compilation.
						// The solution here is to directly resolve rollup to its d.ts file.
						paths: {
							rollup: ['./node_modules/rollup/dist/rollup.d.ts']
						},
						types: ['node']
					}
				}
			}) as ShikiTransformer
		],
		config(md) {
			transposeTables(md);
		},
		linkify: false,
		toc: {
			level: [2, 3, 4]
		}
	},
	themeConfig: {
		algolia: {
			apiKey: '233d24494bdf54811b5c3181883b5ee3',
			appId: 'V5XQ4IDZSG',
			indexName: 'rollupjs'
		},
		editLink: {
			pattern: 'https://github.com/rollup/rollup/edit/master/docs/:path',
			text: 'Edit this page on GitHub'
		},
		footer: {
			copyright: 'Copyright © 2015-present Rollup contributors',
			message: 'Released under the MIT License.'
		},
		logo: '/rollup-logo.svg',
		nav: [
			{ link: '/introduction/', text: 'guide' },
			{ link: '/repl/', text: 'repl' },
			{ link: 'https://is.gd/rollup_chat', text: 'chat' },
			{ link: 'https://opencollective.com/rollup', text: 'opencollective' }
		],
		outline: 'deep',
		sidebar: [
			{
				items: [
					{
						link: '/introduction/',
						text: 'Introduction'
					},
					{
						link: '/command-line-interface/',
						text: 'Command Line Interface'
					},
					{
						link: '/javascript-api/',
						text: 'JavaScript API'
					}
				],
				text: 'Getting started'
			},
			{
				items: [
					{
						link: '/tutorial/',
						text: 'Tutorial'
					},
					{
						link: '/es-module-syntax/',
						text: 'ES Module Syntax'
					},
					{
						link: '/browser/',
						text: 'Running Rollup in a Browser'
					},
					{
						link: '/faqs/',
						text: 'Frequently Asked Questions'
					},
					{
						link: '/troubleshooting/',
						text: 'Troubleshooting'
					},
					{
						link: '/security/',
						text: 'Security'
					},
					{
						link: '/rollup-5-announcement/',
						text: 'Rollup 5 Announcement'
					},
					{
						link: '/migration/',
						text: 'Migrating to Rollup 5'
					},
					{
						link: '/tools/',
						text: 'Other Tools'
					}
				],
				text: 'More info'
			},
			{
				items: [
					{
						link: '/configuration-options/',
						text: 'Configuration Options'
					},
					{
						link: '/plugin-development/',
						text: 'Plugin Development'
					}
				],
				text: 'API'
			}
		],
		socialLinks: [
			{ icon: 'github', link: 'https://github.com/rollup/rollup' },
			{ icon: 'mastodon', link: 'https://m.webtoo.ls/@rollupjs' }
		]
	},
	title: 'Rollup',
	transformPageData,
	vite: {
		optimizeDeps: { exclude: ['@rollup/pluginutils'] },
		plugins: [
			replacePathPicomatch(),
			replaceBrowserModules(),
			renderMermaidGraphsPlugin(),
			replaceBrowserModules(),
			{
				apply: 'build',
				enforce: 'pre',
				name: 'replace-local-rollup',
				resolveId(source) {
					if (source.includes('/browser-entry')) {
						return false;
					}
				}
			},
			examplesPlugin(),
			alias(moduleAliases) as Plugin
		],
		ssr: { noExternal: ['pinia'] }
	}
});
