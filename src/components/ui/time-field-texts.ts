/**
 * The words of the time field (AQP-524): the part of the time each box is, as a screen reader says it after the field's own label ("Deadline time, hours"), what a part that has nothing in it is called, and
 * what is drawn in an empty hours or minutes box. The one place the field gets them from.
 */

export const HOURS_NAME = 'hours';
export const MINUTES_NAME = 'minutes';
export const PERIOD_NAME = 'AM or PM';

/** The value text of an hours or minutes box that is empty (`aria-valuetext`; there is no `aria-valuenow` then). */
export const EMPTY_SEGMENT = 'Empty';

/** Drawn in an empty hours or minutes box, as the browser's own time field does. */
export const SEGMENT_PLACEHOLDER = '--';
