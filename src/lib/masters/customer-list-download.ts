/**
 * What the customer list's download route and the page share (STORY-14.04, AQP-585 AC-8): the route's address and the header that carries the number of customers in the file, so the page can say "It holds your 7
 * active customers" without reading the file. Pure and client-safe: it imports nothing from the server.
 */

export const CUSTOMER_LIST_DOWNLOAD_PATH = '/api/v1/customers/export';

/** The number of customers in the file, as digits. */
export const CUSTOMER_COUNT_HEADER = 'X-Customer-Count';
