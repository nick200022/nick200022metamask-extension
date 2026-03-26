import path from 'path';
import { promises as fs } from 'fs';
import { test as pwTest, expect } from '@playwright/test';
import { PageLoadBenchmark } from '../../benchmarks/flows/page-load/dapp-page-load-benchmark';
import { DAPP_URL } from '../../constants';

pwTest.describe('Page Load Benchmark', () => {
  let benchmark: PageLoadBenchmark;
  const outputPath = path.join(
    process.cwd(),
    '/test-artifacts/benchmarks/dapp-page-load-benchmark-results.json',
  );

  pwTest.beforeAll(async () => {
    await fs.mkdir(`${process.cwd()}/test-artifacts/benchmarks`, {
      recursive: true,
    });
    const extensionPath = path.join(process.cwd(), 'dist', 'chrome');
    benchmark = new PageLoadBenchmark(extensionPath);
    await benchmark.setup();
  });

  pwTest.afterAll(async () => {
    await benchmark.cleanup();
  });

  pwTest('Run page load benchmark', async () => {
    const testUrls = [DAPP_URL];

    const browserLoads = parseInt(
      process.env.BENCHMARK_BROWSER_LOADS || '10',
      10,
    );
    const pageLoads = parseInt(process.env.BENCHMARK_PAGE_LOADS || '10', 10);

    await benchmark.runBenchmark(testUrls, browserLoads, pageLoads);

    // Save results in both formats for compatibility during transition
    await benchmark.saveResults(outputPath);

    // Also save in performance benchmark format for unified processing
    const perfBenchmarkPath = outputPath.replace(
      'dapp-page-load-benchmark-results.json',
      'benchmark-chrome-browserify-pageLoadBenchmark.json',
    );
    const results = benchmark.calculateStatistics();
    const perfFormat =
      PageLoadBenchmark.convertToPerformanceBenchmarkFormat(results);
    await fs.writeFile(perfBenchmarkPath, JSON.stringify(perfFormat, null, 2));

    expect(results.length).toBeGreaterThan(0);

    for (const summary of results) {
      expect(summary.samples).toBeGreaterThan(0);
      expect(summary.mean.pageLoadTime).toBeGreaterThan(0);
    }
  });
});
