// Timed request patterns for the loading indicator, in milliseconds.
// Each event is [time, 'start' | 'stop' | 'subscribe']. Without a 'subscribe' event the shell subscribes at 0.
// The reference shell shows the bar while the last value it received is true (`*ngIf="loading$ | async"`).
export const scenarios = {
  'idle, nothing in flight': [],
  'fast request, 50 ms': [[0, 'start'], [50, 'stop']],
  'request of 119 ms': [[0, 'start'], [119, 'stop']],
  'request of exactly 120 ms': [[0, 'start'], [120, 'stop']],
  'request of 121 ms': [[0, 'start'], [121, 'stop']],
  'slow request, 400 ms': [[0, 'start'], [400, 'stop']],
  'start after the idle value has settled': [[300, 'start'], [700, 'stop']],
  'two overlapping requests': [[0, 'start'], [50, 'start'], [100, 'stop'], [300, 'stop']],
  'short gap of 50 ms between two slow requests': [[0, 'start'], [200, 'stop'], [250, 'start'], [500, 'stop']],
  'gap of exactly 120 ms between two slow requests': [[0, 'start'], [200, 'stop'], [320, 'start'], [600, 'stop']],
  'long gap of 200 ms between two slow requests': [[0, 'start'], [200, 'stop'], [400, 'start'], [600, 'stop']],
  'a stop with nothing in flight, then a slow request': [[0, 'stop'], [10, 'start'], [300, 'stop']],
  'ten back-to-back fast requests, 30 ms apart': Array.from({ length: 10 }, (_, i) => [
    [i * 30, 'start'],
    [i * 30 + 20, 'stop'],
  ]).flat(),
  'request that never ends': [[0, 'start']],
  'shell subscribes while a request is in flight': [[0, 'start'], [50, 'subscribe'], [300, 'stop']],
  'shell subscribes after a request ended': [[0, 'start'], [50, 'stop'], [80, 'subscribe']],
};
