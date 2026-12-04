#!/usr/bin/env node
/**
 * Bing Webmaster Tools from the command line, authenticated with an API key.
 * Create the key in Bing Webmaster Tools → Settings → API access and store it as
 * BING_WEBMASTER_API_KEY in secrets/.env (or pass it as environment variable).
 *
 *   node tools/bing-webmaster.mjs sites
 *   node tools/bing-webmaster.mjs traffic <site>                 clicks and impressions per day
 *   node tools/bing-webmaster.mjs queries <site>                 top search queries
 *   node tools/bing-webmaster.mjs pages <site>                   top pages
 *   node tools/bing-webmaster.mjs page-queries <site> <url>      queries leading to one page
 *   node tools/bing-webmaster.mjs crawl-stats <site>
 *   node tools/bing-webmaster.mjs crawl-issues <site>
 *   node tools/bing-webmaster.mjs sitemaps <site>
 *   node tools/bing-webmaster.mjs submit-sitemap <site> <sitemap-url>
 *   node tools/bing-webmaster.mjs url-info <site> <url>          index status of one URL
 *   node tools/bing-webmaster.mjs quota <site>                   remaining URL submissions
 *   node tools/bing-webmaster.mjs submit-url <site> <url>
 *   node tools/bing-webmaster.mjs raw <GET|POST> <method> [json query or body]
 *
 * <site> is the site URL as listed by `sites`, e.g. https://www.marco-starker.de/.
 * Dates in the answers (/Date(…)/) are converted to ISO strings.
 */
import fs from 'node:fs';
import path from 'node:path';

const API      = 'https://ssl.bing.com/webmaster/api.svc/json';
const ENV_FILE = path.join(import.meta.dirname, '..', 'secrets', '.env');

function apiKey() {
    if (process.env.BING_WEBMASTER_API_KEY !== undefined) {
        return process.env.BING_WEBMASTER_API_KEY;
    }

    const line = fs.existsSync(ENV_FILE) === true
        ? fs.readFileSync(ENV_FILE, 'utf8').split('\n').find((entry) => entry.startsWith('BING_WEBMASTER_API_KEY='))
        : undefined;
    if (line === undefined) {
        throw new Error(`BING_WEBMASTER_API_KEY is missing in ${ENV_FILE}`);
    }

    return line.slice('BING_WEBMASTER_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
}

function convertDates(value) {
    if (typeof value === 'string') {
        const match = value.match(/^\/Date\((-?\d+)([+-]\d{4})?\)\/$/);

        return match === null ? value : new Date(Number(match[1])).toISOString();
    }
    if (Array.isArray(value) === true) {
        return value.map(convertDates);
    }
    if (value !== null && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, convertDates(entry)]));
    }

    return value;
}

async function request(method, apiMethod, params = {}) {
    const query    = new URLSearchParams(method === 'GET' ? {...params, apikey: apiKey()} : {apikey: apiKey()});
    const response = await fetch(`${API}/${apiMethod}?${query}`, {
        body:    method === 'GET' ? undefined : JSON.stringify(params),
        headers: {'content-type': 'application/json; charset=utf-8'},
        method:  method,
    });
    const text     = await response.text();
    if (response.ok === false) {
        throw new Error(`${method} ${apiMethod} → ${response.status}: ${text}`);
    }
    const data     = text === '' ? {} : JSON.parse(text);

    return convertDates(data.d === undefined ? data : data.d);
}

const commands = {
    'crawl-issues':   (siteUrl) => request('GET', 'GetCrawlIssues', {siteUrl}),
    'crawl-stats':    (siteUrl) => request('GET', 'GetCrawlStats', {siteUrl}),
    'page-queries':   (siteUrl, page) => request('GET', 'GetPageQueryStats', {page, siteUrl}),
    'pages':          (siteUrl) => request('GET', 'GetPageStats', {siteUrl}),
    'queries':        (siteUrl) => request('GET', 'GetQueryStats', {siteUrl}),
    'quota':          (siteUrl) => request('GET', 'GetUrlSubmissionQuota', {siteUrl}),
    'raw':            (method, apiMethod, params) => request(method.toUpperCase(), apiMethod, params === undefined ? {} : JSON.parse(params)),
    'sitemaps':       (siteUrl) => request('GET', 'GetFeeds', {siteUrl}),
    'sites':          () => request('GET', 'GetUserSites'),
    'submit-sitemap': (siteUrl, feedUrl) => request('POST', 'SubmitFeed', {feedUrl, siteUrl}),
    'submit-url':     (siteUrl, url) => request('POST', 'SubmitUrl', {siteUrl, url}),
    'traffic':        (siteUrl) => request('GET', 'GetRankAndTrafficStats', {siteUrl}),
    'url-info':       (siteUrl, url) => request('GET', 'GetUrlInfo', {siteUrl, url}),
};

const [command, ...args] = process.argv.slice(2);
if (commands[command] === undefined) {
    console.error(`Usage: node bing-webmaster.mjs <${Object.keys(commands).join('|')}> …`);
    process.exit(1);
}

try {
    console.log(JSON.stringify(await commands[command](...args), null, 4));
}
catch (error) {
    console.error(error.message);
    process.exit(1);
}
