#!/usr/bin/env python3
"""Render figure HTML files to PNG via Playwright."""
import sys
import os
import asyncio
from playwright.async_api import async_playwright

FIG_DIR = os.path.dirname(os.path.abspath(__file__))

async def render(html_name, png_name, width=1500, height=None, full_page=True):
    html_path = os.path.join(FIG_DIR, html_name)
    png_path = os.path.join(FIG_DIR, png_name)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(
            viewport={'width': width, 'height': height or 1200},
            device_scale_factor=2,  # 2x for print quality
        )
        page = await ctx.new_page()
        await page.goto(f'file://{html_path}')
        await page.wait_for_load_state('networkidle')
        # Wait briefly for any fonts
        await page.wait_for_timeout(400)
        await page.screenshot(path=png_path, full_page=full_page, omit_background=False)
        await browser.close()
        size = os.path.getsize(png_path) / 1024
        print(f"  ✓ {png_name}: {size:.0f} KB")

async def main():
    print("Rendering figures to PNG (2× scale for print quality)...")
    await render('architecture.html', 'architecture.png', width=1500)
    await render('er-diagram.html', 'er-diagram.png', width=1600)
    await render('ai-workflow.html', 'ai-workflow.png', width=1500)
    print("Done.")

if __name__ == '__main__':
    asyncio.run(main())
