This file is a merged representation of a subset of the codebase, containing files not matching ignore patterns, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching these patterns are excluded: **/node_modules/**, **/.git/**, **/dist/**, **/.env*, **/*.bat
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
````
public/
  favicon.svg
  icons.svg
src/
  assets/
    hero.png
    react.svg
    vite.svg
  components/
    ErrorBoundary.jsx
    KPICard.tsx
    ProtectedRoute.jsx
    Sidebar.jsx
    Topbar.tsx
  contexts/
    AuthContext.jsx
    ERPContext.jsx
  features/
    attendance/
      AttendanceManager.tsx
    auth/
      LoginPage.jsx
    b1-routing/
      ProductionCommandCenter.jsx
    clinical-meals/
      ClinicalMealsManager.jsx
      ClinicalMealsPage.jsx
    dashboard/
      ExecutiveDashboard.tsx
    debt/
      DebtReconciliation.jsx
    dishes/
      DishBOManager.jsx
    documents/
      DocumentManager.jsx
    drinks/
      DrinkRecipeManager.jsx
    finance/
      FinanceControlSuite.jsx
    inventory/
      ExpiryWarningManager.jsx
      ExportManager.jsx
      InventoryProcurementSuite.jsx
      StaffManager.jsx
      StocktakeManager.jsx
    menu-plan/
      MenuOptimizationModule.jsx
    patients/
      PatientManager.jsx
    payroll/
      PayrollManager.tsx
    po/
      PurchaseOrderManager.jsx
    pos/
      Floor2POSScreen.jsx
      PosTerminal.tsx
    pos-sync/
      PosAndKitchenHub.jsx
      PosSyncHub.jsx
    pricing/
      PriceHistoryManager.jsx
    products/
      ProductManager.jsx
    qa/
      InspectionAndPenalty.jsx
    reports/
      PLReport.tsx
    schedule/
      ScheduleManager.jsx
    simulation/
      SimulationDashboard.tsx
      simulationEngine.ts
    staff/
      StaffManager.tsx
    warehouse/
      WarehouseManager.tsx
    waste/
      WasteManager.jsx
    Placeholder.jsx
  layouts/
    MainLayout.tsx
  lib/
    supabase.ts
  App.css
  App.tsx
  index.css
  main.tsx
.gitignore
eslint.config.js
git
index.html
package.json
postcss.config.js
README.md
repomix-output.xml
tailwind.config.js
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
````

# Files

## File: public/favicon.svg
````xml
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="46" fill="none" viewBox="0 0 48 46"><path fill="#863bff" d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" style="fill:#863bff;fill:color(display-p3 .5252 .23 1);fill-opacity:1"/><mask id="a" width="48" height="46" x="0" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M25.842 44.938c-.664.844-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.183c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.498 0-3.579-1.842-3.579H1.133c-.92 0-1.456-1.04-.92-1.787L9.91.473c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.578 1.842 3.578h11.377c.943 0 1.473 1.088.89 1.832L25.843 44.94z" style="fill:#000;fill-opacity:1"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#ede6ff" rx="5.508" ry="14.704" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -4.47 31.516)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#ede6ff" rx="10.399" ry="29.851" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -39.328 7.883)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#7e14ff" rx="5.508" ry="30.487" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -25.913 -14.639)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -32.644 -3.334)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -34.34 30.47)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#ede6ff" rx="14.072" ry="22.078" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="rotate(93.35 24.506 48.493)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx=".387" cy="8.972" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(39.51 .387 8.972)"/></g><g filter="url(#k)"><ellipse cx="47.523" cy="-6.092" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 47.523 -6.092)"/></g><g filter="url(#l)"><ellipse cx="41.412" cy="6.333" fill="#47bfff" rx="5.971" ry="9.665" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 41.412 6.333)"/></g><g filter="url(#m)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#n)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#o)"><ellipse cx="35.651" cy="29.907" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 35.651 29.907)"/></g><g filter="url(#p)"><ellipse cx="38.418" cy="32.4" fill="#47bfff" rx="5.971" ry="15.297" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 38.418 32.4)"/></g></g><defs><filter id="b" width="60.045" height="41.654" x="-19.77" y="16.149" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-54.613" y="-7.533" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-49.64" y="2.03" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-45.045" y="20.029" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-43.513" y="21.178" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="15.756" y="-17.901" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-27.636" y="-22.853" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="20.116" y="-38.415" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="24.641" y="-11.323" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="8.244" y="-2.416" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="18.713" y="10.588" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter></defs></svg>
````

## File: public/icons.svg
````xml
<svg xmlns="http://www.w3.org/2000/svg">
  <symbol id="bluesky-icon" viewBox="0 0 16 17">
    <g clip-path="url(#bluesky-clip)"><path fill="#08060d" d="M7.75 7.735c-.693-1.348-2.58-3.86-4.334-5.097-1.68-1.187-2.32-.981-2.74-.79C.188 2.065.1 2.812.1 3.251s.241 3.602.398 4.13c.52 1.744 2.367 2.333 4.07 2.145-2.495.37-4.71 1.278-1.805 4.512 3.196 3.309 4.38-.71 4.987-2.746.608 2.036 1.307 5.91 4.93 2.746 2.72-2.746.747-4.143-1.747-4.512 1.702.189 3.55-.4 4.07-2.145.156-.528.397-3.691.397-4.13s-.088-1.186-.575-1.406c-.42-.19-1.06-.395-2.741.79-1.755 1.24-3.64 3.752-4.334 5.099"/></g>
    <defs><clipPath id="bluesky-clip"><path fill="#fff" d="M.1.85h15.3v15.3H.1z"/></clipPath></defs>
  </symbol>
  <symbol id="discord-icon" viewBox="0 0 20 19">
    <path fill="#08060d" d="M16.224 3.768a14.5 14.5 0 0 0-3.67-1.153c-.158.286-.343.67-.47.976a13.5 13.5 0 0 0-4.067 0c-.128-.306-.317-.69-.476-.976A14.4 14.4 0 0 0 3.868 3.77C1.546 7.28.916 10.703 1.231 14.077a14.7 14.7 0 0 0 4.5 2.306q.545-.748.965-1.587a9.5 9.5 0 0 1-1.518-.74q.191-.14.372-.293c2.927 1.369 6.107 1.369 8.999 0q.183.152.372.294-.723.437-1.52.74.418.838.963 1.588a14.6 14.6 0 0 0 4.504-2.308c.37-3.911-.63-7.302-2.644-10.309m-9.13 8.234c-.878 0-1.599-.82-1.599-1.82 0-.998.705-1.82 1.6-1.82.894 0 1.614.82 1.599 1.82.001 1-.705 1.82-1.6 1.82m5.91 0c-.878 0-1.599-.82-1.599-1.82 0-.998.705-1.82 1.6-1.82.893 0 1.614.82 1.599 1.82 0 1-.706 1.82-1.6 1.82"/>
  </symbol>
  <symbol id="documentation-icon" viewBox="0 0 21 20">
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="m15.5 13.333 1.533 1.322c.645.555.967.833.967 1.178s-.322.623-.967 1.179L15.5 18.333m-3.333-5-1.534 1.322c-.644.555-.966.833-.966 1.178s.322.623.966 1.179l1.534 1.321"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M17.167 10.836v-4.32c0-1.41 0-2.117-.224-2.68-.359-.906-1.118-1.621-2.08-1.96-.599-.21-1.349-.21-2.848-.21-2.623 0-3.935 0-4.983.369-1.684.591-3.013 1.842-3.641 3.428C3 6.449 3 7.684 3 10.154v2.122c0 2.558 0 3.838.706 4.726q.306.383.713.671c.76.536 1.79.64 3.581.66"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M3 10a2.78 2.78 0 0 1 2.778-2.778c.555 0 1.209.097 1.748-.047.48-.129.854-.503.982-.982.145-.54.048-1.194.048-1.749a2.78 2.78 0 0 1 2.777-2.777"/>
  </symbol>
  <symbol id="github-icon" viewBox="0 0 19 19">
    <path fill="#08060d" fill-rule="evenodd" d="M9.356 1.85C5.05 1.85 1.57 5.356 1.57 9.694a7.84 7.84 0 0 0 5.324 7.44c.387.079.528-.168.528-.376 0-.182-.013-.805-.013-1.454-2.165.467-2.616-.935-2.616-.935-.349-.91-.864-1.143-.864-1.143-.71-.48.051-.48.051-.48.787.051 1.2.805 1.2.805.695 1.194 1.817.857 2.268.649.064-.507.27-.857.49-1.052-1.728-.182-3.545-.857-3.545-3.87 0-.857.31-1.558.8-2.104-.078-.195-.349-1 .077-2.078 0 0 .657-.208 2.14.805a7.5 7.5 0 0 1 1.946-.26c.657 0 1.328.092 1.946.26 1.483-1.013 2.14-.805 2.14-.805.426 1.078.155 1.883.078 2.078.502.546.799 1.247.799 2.104 0 3.013-1.818 3.675-3.558 3.87.284.247.528.714.528 1.454 0 1.052-.012 1.896-.012 2.156 0 .208.142.455.528.377a7.84 7.84 0 0 0 5.324-7.441c.013-4.338-3.48-7.844-7.773-7.844" clip-rule="evenodd"/>
  </symbol>
  <symbol id="social-icon" viewBox="0 0 20 20">
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M12.5 6.667a4.167 4.167 0 1 0-8.334 0 4.167 4.167 0 0 0 8.334 0"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M2.5 16.667a5.833 5.833 0 0 1 8.75-5.053m3.837.474.513 1.035c.07.144.257.282.414.309l.93.155c.596.1.736.536.307.965l-.723.73a.64.64 0 0 0-.152.531l.207.903c.164.715-.213.991-.84.618l-.872-.52a.63.63 0 0 0-.577 0l-.872.52c-.624.373-1.003.094-.84-.618l.207-.903a.64.64 0 0 0-.152-.532l-.723-.729c-.426-.43-.289-.864.306-.964l.93-.156a.64.64 0 0 0 .412-.31l.513-1.034c.28-.562.735-.562 1.012 0"/>
  </symbol>
  <symbol id="x-icon" viewBox="0 0 19 19">
    <path fill="#08060d" fill-rule="evenodd" d="M1.893 1.98c.052.072 1.245 1.769 2.653 3.77l2.892 4.114c.183.261.333.48.333.486s-.068.089-.152.183l-.522.593-.765.867-3.597 4.087c-.375.426-.734.834-.798.905a1 1 0 0 0-.118.148c0 .01.236.017.664.017h.663l.729-.83c.4-.457.796-.906.879-.999a692 692 0 0 0 1.794-2.038c.034-.037.301-.34.594-.675l.551-.624.345-.392a7 7 0 0 1 .34-.374c.006 0 .93 1.306 2.052 2.903l2.084 2.965.045.063h2.275c1.87 0 2.273-.003 2.266-.021-.008-.02-1.098-1.572-3.894-5.547-2.013-2.862-2.28-3.246-2.273-3.266.008-.019.282-.332 2.085-2.38l2-2.274 1.567-1.782c.022-.028-.016-.03-.65-.03h-.674l-.3.342a871 871 0 0 1-1.782 2.025c-.067.075-.405.458-.75.852a100 100 0 0 1-.803.91c-.148.172-.299.344-.99 1.127-.304.343-.32.358-.345.327-.015-.019-.904-1.282-1.976-2.808L6.365 1.85H1.8zm1.782.91 8.078 11.294c.772 1.08 1.413 1.973 1.425 1.984.016.017.241.02 1.05.017l1.03-.004-2.694-3.766L7.796 5.75 5.722 2.852l-1.039-.004-1.039-.004z" clip-rule="evenodd"/>
  </symbol>
</svg>
````

## File: src/assets/react.svg
````xml
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" role="img" class="iconify iconify--logos" width="35.93" height="32" preserveAspectRatio="xMidYMid meet" viewBox="0 0 256 228"><path fill="#00D8FF" d="M210.483 73.824a171.49 171.49 0 0 0-8.24-2.597c.465-1.9.893-3.777 1.273-5.621c6.238-30.281 2.16-54.676-11.769-62.708c-13.355-7.7-35.196.329-57.254 19.526a171.23 171.23 0 0 0-6.375 5.848a155.866 155.866 0 0 0-4.241-3.917C100.759 3.829 77.587-4.822 63.673 3.233C50.33 10.957 46.379 33.89 51.995 62.588a170.974 170.974 0 0 0 1.892 8.48c-3.28.932-6.445 1.924-9.474 2.98C17.309 83.498 0 98.307 0 113.668c0 15.865 18.582 31.778 46.812 41.427a145.52 145.52 0 0 0 6.921 2.165a167.467 167.467 0 0 0-2.01 9.138c-5.354 28.2-1.173 50.591 12.134 58.266c13.744 7.926 36.812-.22 59.273-19.855a145.567 145.567 0 0 0 5.342-4.923a168.064 168.064 0 0 0 6.92 6.314c21.758 18.722 43.246 26.282 56.54 18.586c13.731-7.949 18.194-32.003 12.4-61.268a145.016 145.016 0 0 0-1.535-6.842c1.62-.48 3.21-.974 4.76-1.488c29.348-9.723 48.443-25.443 48.443-41.52c0-15.417-17.868-30.326-45.517-39.844Zm-6.365 70.984c-1.4.463-2.836.91-4.3 1.345c-3.24-10.257-7.612-21.163-12.963-32.432c5.106-11 9.31-21.767 12.459-31.957c2.619.758 5.16 1.557 7.61 2.4c23.69 8.156 38.14 20.213 38.14 29.504c0 9.896-15.606 22.743-40.946 31.14Zm-10.514 20.834c2.562 12.94 2.927 24.64 1.23 33.787c-1.524 8.219-4.59 13.698-8.382 15.893c-8.067 4.67-25.32-1.4-43.927-17.412a156.726 156.726 0 0 1-6.437-5.87c7.214-7.889 14.423-17.06 21.459-27.246c12.376-1.098 24.068-2.894 34.671-5.345a134.17 134.17 0 0 1 1.386 6.193ZM87.276 214.515c-7.882 2.783-14.16 2.863-17.955.675c-8.075-4.657-11.432-22.636-6.853-46.752a156.923 156.923 0 0 1 1.869-8.499c10.486 2.32 22.093 3.988 34.498 4.994c7.084 9.967 14.501 19.128 21.976 27.15a134.668 134.668 0 0 1-4.877 4.492c-9.933 8.682-19.886 14.842-28.658 17.94ZM50.35 144.747c-12.483-4.267-22.792-9.812-29.858-15.863c-6.35-5.437-9.555-10.836-9.555-15.216c0-9.322 13.897-21.212 37.076-29.293c2.813-.98 5.757-1.905 8.812-2.773c3.204 10.42 7.406 21.315 12.477 32.332c-5.137 11.18-9.399 22.249-12.634 32.792a134.718 134.718 0 0 1-6.318-1.979Zm12.378-84.26c-4.811-24.587-1.616-43.134 6.425-47.789c8.564-4.958 27.502 2.111 47.463 19.835a144.318 144.318 0 0 1 3.841 3.545c-7.438 7.987-14.787 17.08-21.808 26.988c-12.04 1.116-23.565 2.908-34.161 5.309a160.342 160.342 0 0 1-1.76-7.887Zm110.427 27.268a347.8 347.8 0 0 0-7.785-12.803c8.168 1.033 15.994 2.404 23.343 4.08c-2.206 7.072-4.956 14.465-8.193 22.045a381.151 381.151 0 0 0-7.365-13.322Zm-45.032-43.861c5.044 5.465 10.096 11.566 15.065 18.186a322.04 322.04 0 0 0-30.257-.006c4.974-6.559 10.069-12.652 15.192-18.18ZM82.802 87.83a323.167 323.167 0 0 0-7.227 13.238c-3.184-7.553-5.909-14.98-8.134-22.152c7.304-1.634 15.093-2.97 23.209-3.984a321.524 321.524 0 0 0-7.848 12.897Zm8.081 65.352c-8.385-.936-16.291-2.203-23.593-3.793c2.26-7.3 5.045-14.885 8.298-22.6a321.187 321.187 0 0 0 7.257 13.246c2.594 4.48 5.28 8.868 8.038 13.147Zm37.542 31.03c-5.184-5.592-10.354-11.779-15.403-18.433c4.902.192 9.899.29 14.978.29c5.218 0 10.376-.117 15.453-.343c-4.985 6.774-10.018 12.97-15.028 18.486Zm52.198-57.817c3.422 7.8 6.306 15.345 8.596 22.52c-7.422 1.694-15.436 3.058-23.88 4.071a382.417 382.417 0 0 0 7.859-13.026a347.403 347.403 0 0 0 7.425-13.565Zm-16.898 8.101a358.557 358.557 0 0 1-12.281 19.815a329.4 329.4 0 0 1-23.444.823c-7.967 0-15.716-.248-23.178-.732a310.202 310.202 0 0 1-12.513-19.846h.001a307.41 307.41 0 0 1-10.923-20.627a310.278 310.278 0 0 1 10.89-20.637l-.001.001a307.318 307.318 0 0 1 12.413-19.761c7.613-.576 15.42-.876 23.31-.876H128c7.926 0 15.743.303 23.354.883a329.357 329.357 0 0 1 12.335 19.695a358.489 358.489 0 0 1 11.036 20.54a329.472 329.472 0 0 1-11 20.722Zm22.56-122.124c8.572 4.944 11.906 24.881 6.52 51.026c-.344 1.668-.73 3.367-1.15 5.09c-10.622-2.452-22.155-4.275-34.23-5.408c-7.034-10.017-14.323-19.124-21.64-27.008a160.789 160.789 0 0 1 5.888-5.4c18.9-16.447 36.564-22.941 44.612-18.3ZM128 90.808c12.625 0 22.86 10.235 22.86 22.86s-10.235 22.86-22.86 22.86s-22.86-10.235-22.86-22.86s10.235-22.86 22.86-22.86Z"></path></svg>
````

## File: src/assets/vite.svg
````xml
<svg xmlns="http://www.w3.org/2000/svg" width="77" height="47" fill="none" aria-labelledby="vite-logo-title" viewBox="0 0 77 47"><title id="vite-logo-title">Vite</title><style>.parenthesis{fill:#000}@media (prefers-color-scheme:dark){.parenthesis{fill:#fff}}</style><path fill="#9135ff" d="M40.151 45.71c-.663.844-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.493c-.92 0-1.457-1.04-.92-1.788l7.479-10.471c1.07-1.498 0-3.578-1.842-3.578H15.443c-.92 0-1.456-1.04-.92-1.788l9.696-13.576c.213-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.472c-1.07 1.497 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.087.89 1.83L40.153 45.712z"/><mask id="a" width="48" height="47" x="14" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M40.047 45.71c-.663.843-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.389c-.92 0-1.457-1.04-.92-1.788l7.479-10.472c1.07-1.497 0-3.578-1.842-3.578H15.34c-.92 0-1.456-1.04-.92-1.788l9.696-13.575c.213-.297.556-.474.92-.474H53.93c.92 0 1.456 1.04.92 1.788L47.37 13.03c-1.07 1.498 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.088.89 1.831L40.049 45.712z"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#eee6ff" rx="5.508" ry="14.704" transform="rotate(269.814 20.96 11.29)scale(-1 1)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#eee6ff" rx="10.399" ry="29.851" transform="rotate(89.814 -16.902 -8.275)scale(1 -1)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#8900ff" rx="5.508" ry="30.487" transform="rotate(89.814 -19.197 -7.127)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#8900ff" rx="5.508" ry="30.599" transform="rotate(89.814 -25.928 4.177)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#8900ff" rx="5.508" ry="30.599" transform="rotate(89.814 -25.738 5.52)scale(1 -1)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#eee6ff" rx="14.072" ry="22.078" transform="rotate(93.35 31.245 55.578)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#8900ff" rx="3.47" ry="21.501" transform="rotate(89.009 35.419 55.202)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#8900ff" rx="3.47" ry="21.501" transform="rotate(89.009 35.419 55.202)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx="14.592" cy="9.743" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(39.51 14.592 9.743)"/></g><g filter="url(#k)"><ellipse cx="61.728" cy="-5.321" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 61.728 -5.32)"/></g><g filter="url(#l)"><ellipse cx="55.618" cy="7.104" fill="#00c2ff" rx="5.971" ry="9.665" transform="rotate(37.892 55.618 7.104)"/></g><g filter="url(#m)"><ellipse cx="12.326" cy="39.103" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 12.326 39.103)"/></g><g filter="url(#n)"><ellipse cx="12.326" cy="39.103" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 12.326 39.103)"/></g><g filter="url(#o)"><ellipse cx="49.857" cy="30.678" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 49.857 30.678)"/></g><g filter="url(#p)"><ellipse cx="52.623" cy="33.171" fill="#00c2ff" rx="5.971" ry="15.297" transform="rotate(37.892 52.623 33.17)"/></g></g><path d="M6.919 0c-9.198 13.166-9.252 33.575 0 46.789h6.215c-9.25-13.214-9.196-33.623 0-46.789zm62.424 0h-6.215c9.198 13.166 9.252 33.575 0 46.789h6.215c9.25-13.214 9.196-33.623 0-46.789" class="parenthesis"/><defs><filter id="b" width="60.045" height="41.654" x="-5.564" y="16.92" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-40.407" y="-6.762" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-35.435" y="2.801" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-30.84" y="20.8" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-29.307" y="21.949" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="29.961" y="-17.13" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="37.754" y="3.055" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="37.754" y="3.055" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-13.43" y="-22.082" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="34.321" y="-37.644" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="38.847" y="-10.552" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-15.081" y="6.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-15.081" y="6.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="22.45" y="-1.645" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="32.919" y="11.36" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter></defs></svg>
````

## File: src/components/ErrorBoundary.jsx
````javascript
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-red-50 border border-red-200 rounded-2xl m-6">
          <h1 className="text-xl font-bold text-red-700 mb-2">Đã xảy ra lỗi giao diện!</h1>
          <p className="text-red-600 mb-4">Trang này đang gặp sự cố. Vui lòng thử lại hoặc bấm sang trang khác trên Menu.</p>
          <pre className="bg-white p-4 rounded border border-red-100 text-xs text-red-500 overflow-auto max-h-64">
            {this.state.error?.toString()}
          </pre>
          <button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold"
          >
            Thử tải lại trang này
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
````

## File: src/components/KPICard.tsx
````typescript
import { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string;
  subValue?: string;
  icon: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  status?: 'safe' | 'warning' | 'critical';
}

export default function KPICard({ title, value, subValue, icon, status = 'safe' }: KPICardProps) {
  // Logic cảnh báo màu thông minh
  const getStatusColors = () => {
    switch (status) {
      case 'critical': return 'bg-red-50 border-red-200 text-red-600';
      case 'warning': return 'bg-amber-50 border-amber-200 text-amber-600';
      default: return 'bg-white border-slate-200 text-slate-800';
    }
  };

  const getValueColor = () => {
    switch (status) {
      case 'critical': return 'text-red-600 animate-pulse';
      case 'warning': return 'text-amber-600';
      default: return 'text-slate-900';
    }
  };

  return (
    <div className={`p-5 rounded-2xl shadow-sm border ${getStatusColors()} transition-all`}>
      <div className="flex justify-between items-start mb-2">
        <p className="text-sm font-medium opacity-80">{title}</p>
        <div className="p-2 bg-slate-100/50 rounded-lg">{icon}</div>
      </div>
      <p className={`text-3xl font-black ${getValueColor()}`}>{value}</p>
      {subValue && <p className="text-xs font-medium mt-2 opacity-70">{subValue}</p>}
    </div>
  );
}
````

## File: src/components/ProtectedRoute.jsx
````javascript
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { session, userRole, loading } = useAuth();

  // 1. Nếu đang trong quá trình kiểm tra đăng nhập, hiển thị màn hình chờ
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium text-sm">Đang kiểm tra quyền truy cập...</p>
        </div>
      </div>
    );
  }

  // 2. Nếu chưa đăng nhập, đá về trang /login
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  
  // 3. Nếu đã đăng nhập nhưng không đủ quyền (Role), đá về trang chủ
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/" replace />; 
  }

  // 4. Hợp lệ, cho phép hiển thị trang con
  return <Outlet />;
}
````

## File: src/components/Sidebar.jsx
````javascript
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, RefreshCw, ShoppingCart, Utensils, 
  Syringe, ChefHat, Store, ShieldAlert, FolderOpen,
  Package, Coffee, CalendarDays, Activity, 
  Box, ArrowDownToLine, ArrowRightLeft, ClipboardCheck, AlertTriangle, Tag, FileText,
  Users, PieChart, CreditCard, Wallet, UserCog, Clock, 
  ChevronDown, ChevronRight, ChevronLeft, LogOut, User
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const menuGroups = [
  {
    groupTitle: 'I. BÁN HÀNG & ĐIỂM BÁN',
    items: [
      { id: 'dashboard', title: 'Bảng điều khiển', icon: <LayoutDashboard size={18} />, path: '/', roles: ['admin', 'manager'] },
      { id: 'pos-sync', title: 'Trung tâm Đồng bộ POS', icon: <RefreshCw size={18} />, path: '/pos-sync-hub', roles: ['admin', 'manager'] },
      { id: 'pos-mart', title: 'POS Siêu thị (T1 & T4)', icon: <ShoppingCart size={18} />, path: '/pos-mart', roles: ['admin', 'cashier'] },
      { id: 'pos-canteen', title: 'POS Ẩm thực Tầng 2', icon: <Utensils size={18} />, path: '/pos-canteen', roles: ['admin', 'cashier'] },
    ]
  },
  {
    groupTitle: 'II. DANH MỤC & ĐỊNH MỨC',
    items: [
      { id: 'products', title: 'Hàng hóa Siêu thị', icon: <Package size={18} />, path: '/products', roles: ['admin', 'warehouse', 'manager'] },
      { id: 'dishes', title: 'Món ăn & BOM', icon: <ChefHat size={18} />, path: '/dishes', roles: ['admin', 'chef', 'manager'] },
      { id: 'drinks', title: 'Đồ uống & Pha chế', icon: <Coffee size={18} />, path: '/drinks', roles: ['admin', 'chef', 'cashier'] },
      { id: 'menu-plan', title: 'Kế hoạch Thực đơn', icon: <CalendarDays size={18} />, path: '/menu-plan', roles: ['admin', 'chef'] },
    ]
  },
  {
    groupTitle: 'III. BẾP B1 & DINH DƯỠNG',
    items: [
      // 2 MỤC MỚI NẰM Ở ĐÂY
      { id: 'b1-routing', title: 'Chỉ huy Sản xuất B1', icon: <ChefHat size={18} />, path: '/b1-routing', roles: ['admin', 'chef', 'manager'] },
      { id: 'patients', title: 'Quản lý Bệnh nhân', icon: <Users size={18} />, path: '/patients', roles: ['admin', 'manager', 'chef'] },
      
      { id: 'clinical-meals', title: 'Suất ăn Bệnh lý', icon: <Syringe size={18} />, path: '/clinical-meals', roles: ['admin', 'chef', 'manager'] },
      { id: 'waste', title: 'Giám sát Hao hụt', icon: <Activity size={18} />, path: '/waste', roles: ['admin', 'chef', 'manager'] },
    ]
  },
  {
    groupTitle: 'IV. QUẢN TRỊ KHO TOÀN DIỆN',
    items: [
      { id: 'inventory', title: 'Tổng quan Tồn kho', icon: <Box size={18} />, path: '/inventory', roles: ['admin', 'warehouse'] },
      { id: 'import', title: 'Nhập Kho & NCC', icon: <ArrowDownToLine size={18} />, path: '/import', roles: ['admin', 'warehouse'] },
      { id: 'export', title: 'Xuất Kho & Điều chuyển', icon: <ArrowRightLeft size={18} />, path: '/export', roles: ['admin', 'warehouse'] },
      { id: 'stocktake', title: 'Kiểm Kê Kho', icon: <ClipboardCheck size={18} />, path: '/stocktake', roles: ['admin', 'warehouse'] },
      { id: 'expiry', title: 'Cảnh báo Hạn dùng', icon: <AlertTriangle size={18} />, path: '/expiry', roles: ['admin', 'warehouse'] },
      { id: 'pricing', title: 'Bảng Báo giá', icon: <Tag size={18} />, path: '/pricing', roles: ['admin', 'accountant'] },
      { id: 'po', title: 'Đơn mua hàng (PO)', icon: <FileText size={18} />, path: '/po', roles: ['admin', 'accountant'] },
    ]
  },
  {
    groupTitle: 'V. TÀI CHÍNH & NHÂN SỰ',
    items: [
      { id: 'finance', title: 'Tài chính & P&L', icon: <PieChart size={18} />, path: '/finance', roles: ['admin', 'manager', 'accountant'] },
      { id: 'debt', title: 'Đối soát Công nợ', icon: <CreditCard size={18} />, path: '/debt', roles: ['admin', 'manager', 'accountant'] },
      { id: 'schedule', title: 'Xếp lịch trực', icon: <CalendarDays size={18} />, path: '/schedule', roles: ['admin', 'manager'] },
      { id: 'attendance', title: 'Máy Chấm Công', icon: <Clock size={18} />, path: '/attendance', roles: ['admin', 'manager'] },
      { id: 'payroll', title: 'Bảng công & Lương', icon: <Wallet size={18} />, path: '/payroll', roles: ['admin', 'accountant'] },
      { id: 'staff', title: 'Quản lý Nhân sự', icon: <UserCog size={18} />, path: '/staff', roles: ['admin', 'manager'] },
    ]
  },
  {
    groupTitle: 'VI. KIỂM TRA & TÀI LIỆU',
    items: [
      { id: 'qa-inspection', title: 'Nhật ký Xử phạt', icon: <ShieldAlert size={18} />, path: '/qa-inspection', roles: ['admin', 'manager'] },
      { id: 'documents', title: 'Kho Tài liệu', icon: <FolderOpen size={18} />, path: '/documents', roles: ['admin', 'manager', 'chef'] },
    ]
  }
];

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const location = useLocation();
  const { userRole, logout } = useAuth();
  
  // Lấy quyền hiện tại, nếu chưa load xong thì mặc định là viewer (để ẩn hết menu)
  const currentRole = userRole || 'viewer'; 

  useEffect(() => {
    menuGroups.forEach(group => {
      if (group.items.some(item => item.path === location.pathname)) {
        setOpenGroups(prev => ({ ...prev, [group.groupTitle]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (groupTitle) => {
    if (isCollapsed) { setIsCollapsed(false); setOpenGroups(prev => ({ ...prev, [groupTitle]: true })); return; }
    setOpenGroups(prev => ({ ...prev, [groupTitle]: !prev[groupTitle] }));
  };

  return (
    <aside className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 min-h-screen border-r border-slate-800 relative z-40 shadow-xl ${isCollapsed ? 'w-20' : 'w-72'}`}>
      <div className={`h-16 flex items-center border-b border-slate-800 shrink-0 sticky top-0 bg-slate-900 z-10 ${isCollapsed ? 'justify-center' : 'justify-between px-4'}`}>
        {!isCollapsed && (<div className="flex items-center gap-2"><div className="bg-emerald-500 p-1.5 rounded-lg text-white"><ChefHat size={20} /></div><span className="font-bold text-white text-lg tracking-wide">HNM KITCHENOS</span></div>)}
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">{isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}</button>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar py-4">
        {menuGroups.map((group, gIdx) => {
          const isOpen = openGroups[group.groupTitle];
          // Lọc menu dựa trên quyền của tài khoản đang đăng nhập
          const visibleItems = group.items.filter(item => item.roles.includes(currentRole));
          
          if (visibleItems.length === 0) return null;
          return (
            <div key={gIdx} className="mb-2">
              {!isCollapsed ? (<button onClick={() => toggleGroup(group.groupTitle)} className="w-full flex items-center justify-between px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors"><span className="text-left">{group.groupTitle}</span><ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} /></button>) : (<div className="w-full h-px bg-slate-800 my-4"></div>)}
              <div className={`overflow-hidden transition-all duration-300 ${(!isOpen && !isCollapsed) ? 'max-h-0' : 'max-h-[1000px]'}`}>
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <div key={item.id} className="relative group">
                      <Link to={item.path || '#'} className={`flex items-center gap-3 py-2.5 transition-all duration-150 ${isCollapsed ? 'justify-center px-0 mx-2 rounded-lg' : 'px-6 border-l-4'} ${isActive ? (isCollapsed ? 'bg-emerald-600 text-white' : 'bg-emerald-500/10 border-emerald-500 text-emerald-400') : (isCollapsed ? 'hover:bg-slate-800 hover:text-white text-slate-400' : 'border-transparent hover:bg-slate-800/50 hover:text-white text-slate-400')}`}>
                        <div className={`${isActive && !isCollapsed ? 'text-emerald-400' : ''}`}>{item.icon}</div>
                        {!isCollapsed && (<div className="flex-1 flex items-center justify-between"><span className="text-sm font-medium">{item.title}</span></div>)}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800 shrink-0">
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
          {!isCollapsed && (<div className="flex items-center gap-2 overflow-hidden"><div className="bg-slate-700 p-1.5 rounded-full text-slate-300 shrink-0"><User size={16} /></div><div className="truncate"><p className="text-xs font-bold text-white truncate uppercase">{currentRole}</p><p className="text-[10px] text-slate-400">Đang trực</p></div></div>)}
          <button onClick={logout} title="Đăng xuất" className={`p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors ${isCollapsed ? 'mx-auto' : ''}`}><LogOut size={18} /></button>
        </div>
      </div>
    </aside>
  );
}
````

## File: src/components/Topbar.tsx
````typescript
import { useState } from 'react';
import { Bell, Wifi, ChevronDown, UserCircle } from 'lucide-react';

export default function Topbar() {
  const [project, setProject] = useState('Tất cả cơ sở');
  const [role, setRole] = useState('Ban Giám đốc');

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10 relative">
      
      {/* Cụm bên trái: Project Switcher */}
      <div className="flex items-center gap-4">
        <div className="relative group">
          <button className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 transition">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {project}
            <ChevronDown size={16} />
          </button>
          <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            {['Tất cả cơ sở', 'Cơ sở FUNING', 'Cơ sở BDG', 'Bệnh viện Bạch Mai 2'].map((p) => (
              <button 
                key={p}
                onClick={() => setProject(p)}
                className="block w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cụm bên phải: Status, Notifications, Profile */}
      <div className="flex items-center gap-6">
        {/* Status Badge */}
        <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full text-xs font-bold border border-emerald-100">
          <Wifi size={14} />
          Trực tuyến
        </div>

        {/* Chuông thông báo */}
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
        </button>

        {/* Tài khoản & Vai trò */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
          <div className="text-right hidden md:block">
            <p className="text-sm font-bold text-slate-800">Quản trị viên</p>
            <div className="relative group cursor-pointer">
              <p className="text-xs text-blue-600 font-semibold flex items-center justify-end gap-1">
                {role} <ChevronDown size={12} />
              </p>
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                {['Ban Giám đốc', 'Kế toán trưởng', 'Thu mua', 'Bếp trưởng'].map((r) => (
                  <button 
                    key={r}
                    onClick={() => setRole(r)}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-500">
            <UserCircle size={28} />
          </div>
        </div>
      </div>
    </header>
  );
}
````

## File: src/contexts/AuthContext.jsx
````javascript
import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../lib/supabase';

// Thêm giá trị mặc định để tránh lỗi undefined
const AuthContext = createContext({
  session: null,
  userRole: 'viewer',
  loading: false,
  login: async () => {},
  logout: async () => {}
});

export const useAuth = () => useContext(AuthContext);

// ĐÃ CHUYỂN VỀ FALSE ĐỂ BẮT BUỘC ĐĂNG NHẬP THẬT
const DEV_MODE = false; 

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (DEV_MODE) {
      setSession({ user: { id: 'dev-user-id' } });
      setUserRole('admin');
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserRole(session.user.id);
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchUserRole(session.user.id);
      else {
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role_code')
        .eq('user_id', userId)
        .single();
      
      if (error) throw error;
      setUserRole(data?.role_code || 'viewer');
    } catch (err) {
      console.error("Lỗi lấy quyền:", err);
      setUserRole('admin'); // Fallback để dễ test
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    return await supabase.auth.signInWithPassword({ email, password });
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, userRole, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
````

## File: src/contexts/ERPContext.jsx
````javascript
import React, { createContext, useState, useContext } from 'react';

const ERPContext = createContext();
export const useERP = () => useContext(ERPContext);

export const ERPProvider = ({ children }) => {
  const [ingredientPrices, setIngredientPrices] = useState({
    // --- Nguyên liệu nấu ăn ---
    thit_nac: { name: 'Thịt nạc vai', price: 105000, unit: 'kg' },
    thit_ba_chi: { name: 'Thịt ba chỉ', price: 120000, unit: 'kg' },
    bo: { name: 'Thịt bò', price: 260000, unit: 'kg' },
    ga: { name: 'Thịt gà', price: 75000, unit: 'kg' },
    tom: { name: 'Tôm thẻ', price: 170000, unit: 'kg' },
    ca: { name: 'Cá basa', price: 60000, unit: 'kg' },
    dau_phu: { name: 'Đậu phụ', price: 30000, unit: 'kg' },
    trung: { name: 'Trứng gà', price: 55000, unit: 'quả' },
    rau: { name: 'Rau củ', price: 20000, unit: 'kg' },
    gao: { name: 'Gạo tẻ', price: 17000, unit: 'kg' },
    canh: { name: 'Rau nấu canh', price: 15000, unit: 'kg' },
    gia_vi: { name: 'Gia vị nấu ăn', price: 40000, unit: 'kg' },

    // --- Nguyên liệu Pha chế (Mới bổ sung) ---
    cafe_hat: { name: 'Cà phê hạt', price: 250000, unit: 'kg' },
    sua_dac: { name: 'Sữa đặc', price: 25000, unit: 'lon' }, // Lon 380g
    tra_tui_loc: { name: 'Trà túi lọc', price: 150000, unit: 'kg' },
    dao_ngam: { name: 'Đào ngâm', price: 80000, unit: 'kg' },
    cam_tuoi: { name: 'Cam tươi', price: 35000, unit: 'kg' },
    duong: { name: 'Đường cát', price: 22000, unit: 'kg' },
    da_vien: { name: 'Đá viên', price: 5000, unit: 'kg' },
  });

  const [globalMenu, setGlobalMenu] = useState([]);

  const updateIngredientPrice = (id, newPrice) => {
    setIngredientPrices(prev => ({
      ...prev,
      [id]: { ...prev[id], price: Number(newPrice) }
    }));
  };

  return (
    <ERPContext.Provider value={{ ingredientPrices, updateIngredientPrice, globalMenu, setGlobalMenu }}>
      {children}
    </ERPContext.Provider>
  );
};
````

## File: src/features/attendance/AttendanceManager.tsx
````typescript
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, LogIn, LogOut, CheckCircle2, UserCircle2, Sunrise, Utensils } from 'lucide-react';

export default function AttendanceManager() {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [shift, setShift] = useState('Sáng');
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Lấy ngày hôm nay theo định dạng YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    // 1. Lấy danh sách nhân viên
    const { data: userData } = await supabase.from('users').select('*').eq('status', 'ACTIVE');
    if (userData && userData.length > 0) {
      setUsers(userData);
      setSelectedUser(userData[0].user_id);
    }

    // 2. Lấy lịch sử chấm công hôm nay
    const { data: logData } = await supabase
      .from('attendance')
      .select('*, users(full_name, role_code)')
      .eq('work_date', today)
      .order('check_in_time', { ascending: false });
    
    if (logData) setTodayLogs(logData);
    setLoading(false);
  }

  // Hàm xử lý Check-in
  async function handleCheckIn() {
    if (!selectedUser) return;
    setMessage({ text: '', type: '' });

    try {
      const now = new Date();
      const { error } = await supabase.from('attendance').insert({
        user_id: selectedUser,
        work_date: today,
        shift: shift,
        check_in_time: now.toISOString(),
        status: 'PRESENT'
      });

      if (error) {
        if (error.code === '23505') throw new Error('Nhân viên này đã chấm công ca này hôm nay rồi!');
        throw error;
      }

      // Kiểm tra xem có được ăn sáng không (Trước 5h00 sáng theo giờ VN)
      const vnHour = (now.getUTCHours() + 7) % 24;
      const vnMinute = now.getUTCMinutes();
      const isEarly = vnHour < 5 || (vnHour === 5 && vnMinute === 0);

      setMessage({ 
        text: `Check-in thành công! ${isEarly ? '🌟 Được cộng 15.000đ tiền ăn sáng.' : ''}`, 
        type: 'success' 
      });
      fetchData();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  }

  // Hàm xử lý Check-out (Cập nhật giờ ra)
  async function handleCheckOut(logId: string) {
    try {
      const { error } = await supabase
        .from('attendance')
        .update({ check_out_time: new Date().toISOString() })
        .eq('id', logId);

      if (error) throw error;
      fetchData();
    } catch (err: any) {
      alert("Lỗi check-out: " + err.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Máy Chấm Công</h1>
          <p className="text-sm text-slate-500">Hôm nay: {new Date().toLocaleDateString('vi-VN')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: FORM CHECK-IN */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <UserCircle2 className="text-emerald-600" /> Chấm công vào ca
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Chọn nhân viên</label>
              <select 
                value={selectedUser} 
                onChange={e => setSelectedUser(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                {users.map(u => (
                  <option key={u.user_id} value={u.user_id}>{u.full_name} ({u.role_code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Ca làm việc</label>
              <div className="grid grid-cols-2 gap-2">
                {['Sáng', 'Trưa', 'Chiều', 'Đêm'].map(s => (
                  <button
                    key={s}
                    onClick={() => setShift(s)}
                    className={`py-2 rounded-lg text-sm font-semibold border transition ${
                      shift === s ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Ca {s}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={handleCheckIn}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md transition active:scale-95 flex items-center justify-center gap-2 mt-4"
            >
              <LogIn size={20} /> XÁC NHẬN VÀO CA
            </button>

            {message.text && (
              <div className={`p-3 rounded-lg text-sm font-medium text-center ${message.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
                {message.text}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: LỊCH SỬ CHẤM CÔNG HÔM NAY */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock className="text-blue-500" /> Lịch sử vào ca hôm nay
            </h2>
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
              {todayLogs.length} lượt
            </span>
          </div>
          
          {loading ? (
            <div className="p-10 text-center">Đang tải...</div>
          ) : todayLogs.length === 0 ? (
            <div className="p-10 text-center text-slate-400">Chưa có ai chấm công hôm nay</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 border-b">
                  <tr>
                    <th className="p-4">Nhân viên</th>
                    <th className="p-4">Ca</th>
                    <th className="p-4">Giờ vào</th>
                    <th className="p-4 text-center">Phúc lợi</th>
                    <th className="p-4 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {todayLogs.map((log) => {
                    const checkInTime = new Date(log.check_in_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    const isEarly = (new Date(log.check_in_time).getUTCHours() + 7) % 24 <= 5;
                    
                    return (
                      <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-800">{log.users?.full_name}</td>
                        <td className="p-4 font-medium">Ca {log.shift}</td>
                        <td className="p-4 text-emerald-600 font-bold">{checkInTime}</td>
                        <td className="p-4">
                          <div className="flex gap-2 justify-center">
                             <span title="1 suất cơm miễn phí (30k)" className="bg-emerald-100 text-emerald-700 p-1.5 rounded-md flex items-center gap-1 text-xs font-bold">
                               <Utensils size={14} /> Cơm
                             </span>
                             {isEarly && (
                               <span title="Ăn sáng (15k) do đi làm trước 5h" className="bg-amber-100 text-amber-700 p-1.5 rounded-md flex items-center gap-1 text-xs font-bold">
                                 <Sunrise size={14} /> Sáng
                               </span>
                             )}
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          {log.check_out_time ? (
                            <span className="text-slate-400 font-medium flex items-center justify-center gap-1 text-xs">
                              <CheckCircle2 size={14}/> Đã về ({new Date(log.check_out_time).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})})
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleCheckOut(log.id)}
                              className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 mx-auto"
                            >
                              <LogOut size={14}/> Check-out
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
````

## File: src/features/auth/LoginPage.jsx
````javascript
import React, { useState } from 'react';
import { ChefHat, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    
    const { error } = await login(email, password);
    
    if (error) {
      // Bắt lỗi từ Supabase và hiển thị thân thiện
      if (error.message.includes('Invalid login credentials')) {
        setError('Sai email hoặc mật khẩu. Vui lòng thử lại!');
      } else if (error.message.includes('Email not confirmed')) {
        setError('Tài khoản chưa được xác nhận. Vui lòng kiểm tra email.');
      } else {
        setError(error.message);
      }
      setLoading(false);
    } else {
      navigate('/'); // Đăng nhập thành công chuyển về Dashboard
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
        <div className="bg-slate-800 p-6 text-center">
          <div className="bg-emerald-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <ChefHat className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">HNM KITCHENOS</h1>
          <p className="text-slate-400 text-sm mt-1">Đăng nhập vào hệ thống ERP</p>
        </div>
        
        <form onSubmit={handleLogin} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
          
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="email" 
                required
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                placeholder="admin@hnm.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mật khẩu</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="password" 
                required
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md transition disabled:opacity-50"
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
}
````

## File: src/features/b1-routing/ProductionCommandCenter.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  ChefHat, Clock, ArrowRight, CheckCircle, PackageOpen,
  Truck, AlertTriangle, RefreshCw, X, Save, Layers
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const STATUS_FLOW = {
  PENDING: { label: 'Chờ sơ chế', color: 'bg-slate-100 border-slate-300', textColor: 'text-slate-600', next: 'PREPARING' },
  PREPARING: { label: 'Đang nấu', color: 'bg-amber-50 border-amber-300', textColor: 'text-amber-700', next: 'PACKAGED' },
  PACKAGED: { label: 'Đã đóng khay', color: 'bg-blue-50 border-blue-300', textColor: 'text-blue-700', next: 'DELIVERED' },
  DELIVERED: { label: 'Đã giao Tầng 2', color: 'bg-emerald-50 border-emerald-300', textColor: 'text-emerald-700', next: null },
};

export default function ProductionCommandCenter() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Giao Hàng
  const [showDeliverModal, setShowDeliverModal] = useState(null); 
  const [deliverQty, setDeliverQty] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('production_batches')
        .select('*')
        .eq('batch_date', new Date().toISOString().split('T')[0])
        .order('deadline', { ascending: true });
      
      if (error) throw error;
      setBatches(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBatches(); }, []);

  // Tính toán Tiến độ tổng
  const summary = useMemo(() => {
    let phase1Total = 0, phase1Done = 0;
    let phase2Total = 0, phase2Done = 0;
    
    batches.forEach(b => {
      if (b.phase === 'PHASE_1') {
        phase1Total += b.target_qty;
        phase1Done += (b.delivered_qty || 0);
      } else {
        phase2Total += b.target_qty;
        phase2Done += (b.delivered_qty || 0);
      }
    });

    return { phase1Total, phase1Done, phase2Total, phase2Done };
  }, [batches]);

  // Hành động: Chuyển trạng thái
  const handleNextStatus = async (batch) => {
    const nextStatus = STATUS_FLOW[batch.status].next;
    if (!nextStatus) return;

    if (nextStatus === 'DELIVERED') {
      setDeliverQty(batch.target_qty.toString());
      setShowDeliverModal(batch);
      return;
    }

    try {
      const { error } = await supabase
        .from('production_batches')
        .update({ status: nextStatus })
        .eq('batch_id', batch.batch_id);
      
      if (error) throw error;
      fetchBatches();
    } catch (err) {
      alert("Lỗi cập nhật: " + err.message);
    }
  };

  // Hành động: Xác nhận Giao hàng
  const handleConfirmDeliver = async () => {
    if (!deliverQty || Number(deliverQty) <= 0) return alert('Nhập số lượng giao hợp lệ!');
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from('production_batches')
        .update({ 
          status: 'DELIVERED',
          delivered_qty: Number(deliverQty)
        })
        .eq('batch_id', showDeliverModal.batch_id);
      
      if (error) throw error;
      
      setShowDeliverModal(null);
      fetchBatches();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ChefHat className="w-7 h-7 text-rose-600" /> Trung tâm Chỉ huy Sản xuất (Hầm B1)
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý nấu cuốn chiếu (Đợt 1: 70% - Đợt 2: 30%) & Bàn giao Tầng 2</p>
        </div>
        <button onClick={fetchBatches} disabled={loading} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* SUMMARY KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-blue-600 uppercase font-black mb-1 flex items-center gap-1"><Layers className="w-4 h-4"/> Đợt 1 (70% - Cao điểm 10h45)</div>
            <div className="text-2xl font-black text-slate-800">{summary.phase1Done} / {summary.phase1Total} <span className="text-sm font-normal">phần</span></div>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-blue-100 flex items-center justify-center font-bold text-blue-600 bg-blue-50 text-sm">
            {summary.phase1Total > 0 ? Math.round((summary.phase1Done / summary.phase1Total) * 100) : 0}%
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-purple-600 uppercase font-black mb-1 flex items-center gap-1"><Layers className="w-4 h-4"/> Đợt 2 (30% - Bù đắp cuối giờ)</div>
            <div className="text-2xl font-black text-slate-800">{summary.phase2Done} / {summary.phase2Total} <span className="text-sm font-normal">phần</span></div>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-purple-100 flex items-center justify-center font-bold text-purple-600 bg-purple-50 text-sm">
            {summary.phase2Total > 0 ? Math.round((summary.phase2Done / summary.phase2Total) * 100) : 0}%
          </div>
        </div>
      </div>

      {/* KANBAN BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        {Object.entries(STATUS_FLOW).map(([statusKey, statusInfo]) => {
          const columnBatches = batches.filter(b => b.status === statusKey);
          return (
            <div key={statusKey} className={`rounded-xl border-t-4 ${statusInfo.color.split(' ')[1]} bg-slate-50/50 p-3 min-h-[400px]`}>
              <div className="flex justify-between items-center mb-3 px-1">
                <h3 className={`font-black uppercase text-sm ${statusInfo.textColor}`}>{statusInfo.label}</h3>
                <span className="bg-white px-2 py-0.5 rounded-full text-xs font-bold text-slate-500 shadow-sm">{columnBatches.length}</span>
              </div>

              <div className="space-y-3">
                {columnBatches.map(batch => {
                  const isPhase1 = batch.phase === 'PHASE_1';
                  return (
                    <div key={batch.batch_id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-slate-800 text-base leading-tight pr-2">{batch.dish_name}</h4>
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" /> {batch.deadline}
                          </div>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase ${isPhase1 ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                            {isPhase1 ? 'Đợt 1' : 'Đợt 2'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-end mb-3 mt-4">
                        <div>
                          <div className="text-[10px] text-slate-500 uppercase font-bold">Mục tiêu</div>
                          <div className="text-lg font-black text-slate-700">{batch.target_qty} <span className="text-xs font-normal">{batch.unit}</span></div>
                        </div>
                        {batch.status === 'DELIVERED' && (
                          <div className="text-right">
                            <div className="text-[10px] text-emerald-600 mb-0.5 font-bold uppercase">Thực giao</div>
                            <div className="text-lg font-black text-emerald-600">{batch.delivered_qty}</div>
                          </div>
                        )}
                      </div>

                      {/* Nút Hành Động */}
                      {statusInfo.next && (
                        <button 
                          onClick={() => handleNextStatus(batch)}
                          className="w-full py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-900 transition flex items-center justify-center gap-1 mt-3"
                        >
                          {statusInfo.next === 'DELIVERED' ? (
                            <><Truck className="w-3.5 h-3.5"/> Bàn giao</>
                          ) : statusInfo.next === 'PACKAGED' ? (
                            <><PackageOpen className="w-3.5 h-3.5"/> Đóng khay</>
                          ) : (
                            <><ArrowRight className="w-3.5 h-3.5"/> Bắt đầu nấu</>
                          )}
                        </button>
                      )}
                      {!statusInfo.next && (
                        <div className="w-full py-2 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg text-xs font-bold text-center flex items-center justify-center gap-1 mt-3">
                          <CheckCircle className="w-3.5 h-3.5"/> Đã hoàn tất
                        </div>
                      )}
                    </div>
                  );
                })}
                
                {columnBatches.length === 0 && (
                  <div className="text-center py-10 text-slate-400 text-xs italic">Trống</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL BÀN GIAO */}
      {showDeliverModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Truck className="w-5 h-5 text-emerald-400"/> Bàn giao Tầng 2</h3>
              <button onClick={() => setShowDeliverModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
                <div className="font-bold text-slate-800 text-lg">{showDeliverModal.dish_name}</div>
                <div className="text-xs font-bold text-blue-600 mb-1">{showDeliverModal.phase === 'PHASE_1' ? 'ĐỢT 1 (70%)' : 'ĐỢT 2 (30%)'}</div>
                <div className="text-sm text-slate-500">Mục tiêu: {showDeliverModal.target_qty} {showDeliverModal.unit}</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase text-center">Số lượng thực tế giao</label>
                <input 
                  type="number" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-2xl font-black text-center text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  value={deliverQty} 
                  onChange={e => setDeliverQty(e.target.value)} 
                  autoFocus
                />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowDeliverModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleConfirmDeliver} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-2">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận Giao
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/clinical-meals/ClinicalMealsManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import { Syringe, Activity, Soup, CheckCircle, Clock, Plus, Search, Edit2, Printer, X, Save, AlertCircle, Stethoscope, MapPin, QrCode, ClipboardList } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const DIET_TYPES = {
  BOM_XONG: { label: 'Bơm xông Xilanh', color: 'bg-red-100 text-red-700 border-red-300', icon: Syringe },
  AN_NHAT: { label: 'Muối nhạt < 1.5g', color: 'bg-amber-100 text-amber-700 border-amber-300', icon: Activity },
  CHAO_XAY: { label: 'Cháo xay mịn', color: 'bg-blue-100 text-blue-700 border-blue-300', icon: Soup },
  TIEU_DUONG: { label: 'Đái tháo đường', color: 'bg-purple-100 text-purple-700 border-purple-300', icon: Clock },
  BINH_THUONG: { label: 'Bình thường', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: CheckCircle },
};

const STATUS = {
  PENDING: { label: 'Chờ xử lý', color: 'text-slate-600 bg-slate-100' },
  PREPARING: { label: 'Đang chế biến', color: 'text-amber-600 bg-amber-100' },
  PACKAGED: { label: 'Đã đóng gói', color: 'text-blue-600 bg-blue-100' },
  DELIVERED: { label: 'Đã giao khoa', color: 'text-emerald-600 bg-emerald-100' },
};

const EMPTY_FORM = { patient_name: '', bed: '', dept: 'ICU', doctor: '', diagnosis: '', diet: 'BINH_THUONG', formula: '', details: '', time: '11:30' };
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  
  const [showLabelModal, setShowLabelModal] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchMeals = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('clinical_orders').select('*').order('created_at', { ascending: false });
    if (!error) setMeals(data);
    setLoading(false);
  };

  useEffect(() => { fetchMeals(); }, []);

  const filteredMeals = useMemo(() => {
    return meals.filter(m => {
      const matchSearch = m.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) || m.bed?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = filterDept === 'ALL' || m.dept === filterDept;
      return matchSearch && matchDept;
    });
  }, [meals, searchTerm, filterDept]);

  const handleSave = async () => {
    if (!form.patient_name || !form.bed) return alert('Nhập tên và giường!');
    if (editingId) {
      await supabase.from('clinical_orders').update(form).eq('id', editingId);
    } else {
      await supabase.from('clinical_orders').insert([form]);
    }
    setShowOrderModal(false);
    fetchMeals();
  };

  const updateStatus = async (id, status) => {
    await supabase.from('clinical_orders').update({ status }).eq('id', id);
    setMeals(prev => prev.map(m => m.id === id ? { ...m, status } : m));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Syringe className="w-7 h-7 text-rose-600" /> Quản lý Suất ăn Bệnh lý</h1>
          <p className="text-slate-500 mt-1 text-sm">Y lệnh dinh dưỡng chuyên biệt & In tem nhãn nhiệt</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowOrderModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Thêm Y lệnh</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex gap-4">
        <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none">
          <option value="ALL">Tất cả Khoa</option><option value="ICU">ICU</option><option value="Tim Mạch">Tim Mạch</option><option value="Nội Thận">Nội Thận</option>
        </select>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên, giường..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? <div className="p-10 text-center text-slate-500">Đang tải dữ liệu...</div> : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Bệnh nhân / Khoa</th>
                <th className="px-4 py-3 font-semibold">Bác sĩ / Chẩn đoán</th>
                <th className="px-4 py-3 font-semibold">Chế độ</th>
                <th className="px-4 py-3 font-semibold">Công thức</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredMeals.map(meal => {
                const diet = DIET_TYPES[meal.diet] || DIET_TYPES.BINH_THUONG;
                const DietIcon = diet.icon;
                return (
                  <tr key={meal.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{meal.patient_name}</div>
                      <div className="text-xs text-blue-600 font-semibold">{meal.dept} - G.{meal.bed}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-slate-700">{meal.doctor}</div>
                      <div className="text-slate-500 italic mt-1">{meal.diagnosis}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${diet.color}`}><DietIcon className="w-3.5 h-3.5" /> {diet.label}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-normal">
                      <div className="font-semibold text-slate-800">{meal.formula}</div>
                      <div className="text-xs text-red-600 font-medium">{meal.details}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <select value={meal.status} onChange={(e) => updateStatus(meal.id, e.target.value)} className={`px-2 py-1.5 rounded-md text-xs font-bold outline-none cursor-pointer ${STATUS[meal.status]?.color}`}>
                        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setShowLabelModal(meal)} className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold mb-2 w-full flex justify-center gap-1"><Printer className="w-3.5 h-3.5" /> In Tem</button>
                      <button onClick={() => { setForm(meal); setEditingId(meal.id); setShowOrderModal(true); }} className="text-xs font-semibold text-blue-600 hover:underline">Sửa</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* MODALS (Giữ nguyên giao diện như cũ) */}
      {showLabelModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white"><h3 className="font-bold flex items-center gap-2"><Printer className="w-5 h-5 text-emerald-400"/> Xem trước Tem</h3><button onClick={() => setShowLabelModal(null)}><X className="w-5 h-5"/></button></div>
            <div className="p-6 bg-slate-200 flex justify-center">
              <div className="bg-white w-[300px] h-[180px] shadow-lg p-2.5 flex flex-col justify-between border border-slate-300">
                <div className="border-b-2 border-black pb-1 flex justify-between items-start">
                  <div><div className="font-black text-[14px] uppercase">{showLabelModal.patient_name}</div><div className="text-[10px] font-bold">ID: {showLabelModal.id.slice(0,6)}</div></div>
                  <div className="text-[9px] font-black text-white bg-black px-1.5 py-0.5 rounded">BỆNH LÝ</div>
                </div>
                <div className="flex-1">
                  <div className="text-[11px] font-black bg-red-600 text-white px-1 py-0.5 inline-block mb-1 rounded-sm uppercase">{DIET_TYPES[showLabelModal.diet]?.label}</div>
                  <div className="text-[10px] font-bold leading-tight mt-1 line-clamp-2">{showLabelModal.formula}</div>
                </div>
                <div className="flex justify-between items-end border-t pt-1 mt-1">
                  <div><div className="text-[9px] font-bold">Vị trí: {showLabelModal.dept} - G.{showLabelModal.bed}</div><div className="text-[9px] font-bold text-red-600">Dùng trước: {showLabelModal.time}</div></div>
                  <QrCode className="w-8 h-8 text-black" />
                </div>
              </div>
            </div>
            <div className="p-4 flex gap-2"><button onClick={() => setShowLabelModal(null)} className="flex-1 py-2 border rounded-lg font-semibold">Đóng</button><button onClick={() => setShowLabelModal(null)} className="flex-[2] py-2 bg-emerald-600 text-white rounded-lg font-bold flex justify-center gap-2"><CheckCircle className="w-4 h-4"/> Xác nhận In</button></div>
          </div>
        </div>
      )}

      {showOrderModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between text-white"><h3 className="font-bold">{editingId ? 'Sửa' : 'Thêm'} Y lệnh</h3><button onClick={() => setShowOrderModal(false)}><X className="w-5 h-5"/></button></div>
            <div className="p-5 space-y-4">
               <div className="grid grid-cols-2 gap-4">
                  <input type="text" placeholder="Tên BN" className={INPUT_CLS} value={form.patient_name} onChange={e => setForm({...form, patient_name: e.target.value})} />
                  <input type="text" placeholder="Giường (VD: G.12)" className={INPUT_CLS} value={form.bed} onChange={e => setForm({...form, bed: e.target.value})} />
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <select className={INPUT_CLS} value={form.dept} onChange={e => setForm({...form, dept: e.target.value})}><option>ICU</option><option>Tim Mạch</option><option>Nội Thận</option></select>
                  <select className={INPUT_CLS} value={form.diet} onChange={e => setForm({...form, diet: e.target.value})}>{Object.entries(DIET_TYPES).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}</select>
               </div>
               <input type="text" placeholder="Bác sĩ chỉ định" className={INPUT_CLS} value={form.doctor} onChange={e => setForm({...form, doctor: e.target.value})} />
               <input type="text" placeholder="Công thức / Món ăn" className={INPUT_CLS} value={form.formula} onChange={e => setForm({...form, formula: e.target.value})} />
               <textarea placeholder="Ghi chú chi tiết cho Bếp..." className={INPUT_CLS} value={form.details} onChange={e => setForm({...form, details: e.target.value})} />
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2"><button onClick={() => setShowOrderModal(false)} className="px-4 py-2 border rounded-lg">Hủy</button><button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex gap-1"><Save className="w-4 h-4"/> Lưu</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/clinical-meals/ClinicalMealsPage.jsx
````javascript
import { useState } from 'react';
import { 
  HeartPulse, Syringe, AlertTriangle, CheckCircle2, 
  Printer, Plus, X, Search, Filter, Stethoscope 
} from 'lucide-react';

const mockPatients = [
  { 
    id: 'BN-001', name: 'Nguyễn Văn A', bed: 'Giường 12 - Khoa ICU', doctor: 'BS. Trần Văn B', 
    dietType: 'TUBE_FEEDING', dietLabel: 'Bơm xông Xilanh', 
    formula: 'Súp thịt nạc + bí đỏ xay nhuyễn lọc qua rây. Hoàn toàn không nêm muối. Nhiệt độ ấm 38 độ C.',
    instruction: '300ml nạp sẵn 5 xilanh 60ml. Bơm chậm 15 phút/cữ.', 
    time: '11:30', status: 'COOKING' 
  },
  { 
    id: 'BN-002', name: 'Lê Thị C', bed: 'Giường 05 - Tim mạch', doctor: 'BS. Phạm D', 
    dietType: 'LOW_SALT', dietLabel: 'Nhạt <1.5g muối', 
    formula: 'Cơm trắng, thịt gà luộc xé phay, canh bí đao. Gia vị nêm nhạt.',
    instruction: 'Tổng muối cả ngày <1.5g. Không dùng nước mắm.', 
    time: '11:45', status: 'DELIVERED' 
  },
  { 
    id: 'BN-003', name: 'Trần Văn E', bed: 'Giường 22 - Nội thận', doctor: 'BS. Nguyễn F', 
    dietType: 'RENAL', dietLabel: 'Kiêng Đạm/Kali', 
    formula: 'Cháo trắng loãng, thịt bò băm nhuyễn. Hạn chế rau xanh lá.',
    instruction: 'Giảm đạm < 0.6g/kg/ngày. Hạn chế Kali.', 
    time: '11:30', status: 'PENDING' 
  },
  { 
    id: 'BN-004', name: 'Hoàng Thị G', bed: 'Giường 08 - Hồi sức', doctor: 'BS. Lê H', 
    dietType: 'TUBE_FEEDING', dietLabel: 'Bơm xông Xilanh', 
    formula: 'Sữa dinh dưỡng y tế pha sẵn theo chuẩn, không qua chế biến.',
    instruction: '500ml/cữ x 3 cữ. Bơm qua ống thông dạ dày.', 
    time: '14:00', status: 'PENDING' 
  }
];

const getDietBadge = (type) => {
  switch(type) {
    case 'TUBE_FEEDING': return <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1"><Syringe size={12}/> Bơm xông Xilanh</span>;
    case 'LOW_SALT': return <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1"><AlertTriangle size={12}/> Nhạt &lt;1.5g muối</span>;
    case 'RENAL': return <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Kiêng Đạm/Kali</span>;
    default: return <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold">Chế độ khác</span>;
  }
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'PENDING': return <span className="text-amber-600 text-xs font-bold">● Chờ xác nhận</span>;
    case 'COOKING': return <span className="text-blue-600 text-xs font-bold animate-pulse">● Bếp B1 đang nấu</span>;
    case 'DELIVERED': return <span className="text-emerald-600 text-xs font-bold">● Đã giao Khoa</span>;
    default: return null;
  }
};

export default function ClinicalMealsPage() {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredPatients = activeFilter === 'ALL' 
    ? mockPatients 
    : mockPatients.filter(p => p.dietType === activeFilter);

  const tubeFeedings = mockPatients.filter(p => p.dietType === 'TUBE_FEEDING').length;
  const delivered = mockPatients.filter(p => p.status === 'DELIVERED').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <HeartPulse className="text-red-500" /> Suất ăn Bệnh lý (Clinical Nutrition)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Quản lý Y lệnh dinh dưỡng đặc thù từ Bác sĩ chuyển xuống Bếp Hầm B1</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
          <Plus size={18} /> Tạo Y lệnh mới
        </button>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng suất hôm nay</p>
          <p className="text-3xl font-black text-slate-800">24 <span className="text-sm font-medium text-slate-500">suất</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Syringe size={14}/> Ca Bơm xông Xilanh</p>
          <p className="text-3xl font-black text-red-600">{tubeFeedings} <span className="text-sm font-medium text-red-500">ca nặng</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Chế độ Muối/Đường đặc biệt</p>
          <p className="text-3xl font-black text-amber-500">8 <span className="text-sm font-medium text-slate-500">ca</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Đã bàn giao lên Khoa</p>
          <p className="text-3xl font-black text-emerald-600">{delivered} <span className="text-sm font-medium text-slate-500">/ 24</span></p>
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'ALL', label: 'Tất cả' },
          { id: 'TUBE_FEEDING', label: 'Bơm xông Xilanh' },
          { id: 'LOW_SALT', label: 'Ăn nhạt (<2g muối)' },
          { id: 'RENAL', label: 'Tiểu đường/Thận' },
        ].map(f => (
          <button 
            key={f.id} 
            onClick={() => setActiveFilter(f.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeFilter === f.id ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* BẢNG DANH SÁCH Y LỆNH */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
              <tr>
                <th className="p-4 w-48">Bệnh nhân & Giường/Khoa</th>
                <th className="p-4 w-40">Bác sĩ hướng dẫn</th>
                <th className="p-4 w-40">Loại chế độ</th>
                <th className="p-4 w-72">Công thức & Chỉ dẫn của BS cho Bếp B1</th>
                <th className="p-4 text-center">Giờ giao</th>
                <th className="p-4 text-center">Trạng thái</th>
                <th className="p-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map(p => (
                <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{p.name}</div>
                    <div className="text-xs text-blue-600 font-medium mt-0.5">{p.bed}</div>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">{p.doctor}</td>
                  <td className="p-4">{getDietBadge(p.dietType)}</td>
                  <td className="p-4 text-xs text-slate-600">
                    <p className="mb-1"><span className="font-semibold text-slate-800">Công thức:</span> {p.formula}</p>
                    <p className="text-amber-600 font-semibold bg-amber-50 p-1.5 rounded border border-amber-100">Lưu ý: {p.instruction}</p>
                  </td>
                  <td className="p-4 text-center font-bold text-slate-800">{p.time}</td>
                  <td className="p-4 text-center">{getStatusBadge(p.status)}</td>
                  <td className="p-4 text-center">
                    <button className="bg-slate-800 hover:bg-slate-900 text-white p-2 rounded-lg transition flex items-center justify-center mx-auto mb-2" title="In tem dán">
                      <Printer size={16} />
                    </button>
                    <span className="text-[10px] text-slate-500 font-semibold block">In Tem</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO Y LỆNH MỚI */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Tạo Y lệnh Dinh dưỡng mới</h2>
                <p className="text-slate-300 text-sm mt-1">Chuyển trực tiếp xuống màn hình Bếp Hầm B1</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 hover:p-1.5 rounded-lg transition"><X size={20}/></button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Tên Bệnh nhân</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Nguyễn Văn A" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khoa / Số giường</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Khoa ICU - Giường 12" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Loại chế độ ăn (Y lệnh)</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold">
                  <option>Bơm xông bằng Xilanh (Tube feeding)</option>
                  <option>Chế độ Ăn nhạt (Hạn chế muối)</option>
                  <option>Chế độ Tiểu đường / Thận (Kiêng đạm/đường)</option>
                  <option>Chế độ lỏng / Súp xay nhuyễn</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Liều muối/ngày</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: <1.5g" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Thể tích bơm (ml)</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: 250ml" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Số cữ / Ngày</label>
                  <input type="number" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: 4" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú đặc biệt của Bác sĩ / Dặn dò Bếp B1</label>
                <textarea rows="3" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Súp thịt nạc + bí đỏ xay nhuyễn lọc qua rây, không nêm muối..."></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition">Hủy</button>
              <button className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition shadow-sm">Lưu & Chuyển xuống Bếp</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/dashboard/ExecutiveDashboard.tsx
````typescript
import { useState } from 'react';
import { DollarSign, AlertTriangle, TrendingUp, Utensils, Search } from 'lucide-react';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import KPICard from '../../components/KPICard';

// Mock Data cho 2.500 suất ăn
const mockTransactions = [
  { id: 'POS-8291', time: '11:45 01/11', type: 'POS Bán lẻ', amount: 40000, status: 'Thành công' },
  { id: 'POS-8292', time: '11:46 01/11', type: 'Suất công nghiệp', amount: 40000, status: 'Thành công' },
  { id: 'POS-8293', time: '11:47 01/11', type: 'Suất công nghiệp', amount: 28000, status: 'Thành công' },
  { id: 'POS-8294', time: '11:48 01/11', type: 'POS Bán lẻ', amount: 40000, status: 'Hoàn tiền' },
  { id: 'POS-8295', time: '11:50 01/11', type: 'Suất công nghiệp', amount: 40000, status: 'Thành công' },
];

const pieData = [
  { name: 'Thịt & Hải sản', value: 50, color: '#ef4444' },
  { name: 'Rau củ quả', value: 20, color: '#10b981' },
  { name: 'Gạo & Tinh bột', value: 15, color: '#f59e0b' },
  { name: 'Gia vị & Phụ liệu', value: 10, color: '#8b5cf6' },
  { name: 'Vật tư tiêu hao', value: 5, color: '#64748b' },
];

const lineData = [
  { day: '25/10', revenue: 85000000, cost: 40000000 },
  { day: '26/10', revenue: 88000000, cost: 42000000 },
  { day: '27/10', revenue: 92000000, cost: 45000000 },
  { day: '28/10', revenue: 90000000, cost: 43000000 },
  { day: '29/10', revenue: 95000000, cost: 46000000 },
  { day: '30/10', revenue: 92592000, cost: 44623000 },
  { day: '31/10', revenue: 98000000, cost: 48000000 },
];

export default function ExecutiveDashboard() {
  const [timeFilter, setTimeFilter] = useState('Hôm nay');
  const [searchTerm, setSearchTerm] = useState('');

  // Logic xác định trạng thái cảnh báo (Mô phỏng 48.2% -> Critical)
  const foodCostPercent = 48.2;
  const getFCStatus = () => {
    if (foodCostPercent < 35) return 'safe';
    if (foodCostPercent <= 40) return 'warning';
    return 'critical';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Bộ lọc thời gian */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Tổng quan Tài chính</h1>
        <div className="bg-white border border-slate-200 rounded-lg p-1 flex shadow-sm">
          {['Hôm nay', 'Tuần này', 'Tháng này'].map(filter => (
            <button
              key={filter}
              onClick={() => setTimeFilter(filter)}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                timeFilter === filter ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard 
          title="Doanh thu" 
          value="92.592.000 đ" 
          icon={<DollarSign size={20} />} 
        />
        <KPICard 
          title="Food Cost" 
          value={`${foodCostPercent}%`} 
          subValue={`Trần an toàn: 35%`}
          icon={<AlertTriangle size={20} />} 
          status={getFCStatus()}
        />
        <KPICard 
          title="Lợi nhuận ròng" 
          value="+7.823.000 đ" 
          icon={<TrendingUp size={20} />} 
        />
        <KPICard 
          title="Suất đã phát" 
          value="2.500 suất" 
          icon={<Utensils size={20} />} 
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-4">Cơ cấu Food Cost</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                  {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(value) => `${value}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-2 text-xs">
            {pieData.map(d => (
              <span key={d.name} className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}></span> {d.name}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 lg:col-span-2">
          <h3 className="font-bold text-slate-800 mb-4">Xu hướng 7 ngày (Doanh thu vs Chi phí)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{fontSize: 12}} />
                <YAxis tickFormatter={(v) => `${v/1000000}M`} tick={{fontSize: 12}} />
                <Tooltip formatter={(value) => Number(value).toLocaleString('vi-VN') + ' đ'} />
                <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#10b981" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="cost" name="Chi phí" stroke="#ef4444" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h3 className="font-bold text-slate-800">Lịch sử Giao dịch Gần đây</h3>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Tìm mã đơn..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="p-4">Mã đơn</th>
              <th className="p-4">Thời gian</th>
              <th className="p-4">Loại giao dịch</th>
              <th className="p-4 text-right">Số tiền</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {mockTransactions.filter(t => t.id.toLowerCase().includes(searchTerm.toLowerCase())).map((t) => (
              <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4 font-bold text-blue-600">{t.id}</td>
                <td className="p-4 text-slate-600">{t.time}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${t.type === 'POS Bán lẻ' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'}`}>
                    {t.type}
                  </span>
                </td>
                <td className="p-4 text-right font-bold text-slate-800">{t.amount.toLocaleString('vi-VN')} đ</td>
                <td className="p-4 text-center">
                  <span className={`text-xs font-bold ${t.status === 'Thành công' ? 'text-emerald-600' : 'text-red-500'}`}>
                    ● {t.status}
                  </span>
                </td>
                <td className="p-4 text-center">
                  <button className="text-blue-600 hover:underline font-medium text-xs">Chi tiết</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
````

## File: src/features/debt/DebtReconciliation.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard, Search, Plus, TrendingDown, AlertTriangle,
  CheckCircle, X, Save, RefreshCw, Wallet, ArrowRight, Landmark
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

export default function DebtReconciliation() {
  const [suppliers, setSuppliers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals State
  const [showPaymentModal, setShowPaymentModal] = useState(null); // Chứa object supplier
  const [showHistoryModal, setShowHistoryModal] = useState(null);
  
  // Form State
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'BANK_TRANSFER',
    notes: ''
  });
  const [saving, setSaving] = useState(false);

  // Fetch Data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [resSup, resPay] = await Promise.all([
        supabase.from('suppliers').select('*').order('supplier_name'),
        supabase.from('supplier_payments').select('*').order('payment_date', { ascending: false })
      ]);
      if (resSup.error) throw resSup.error;
      if (resPay.error) throw resPay.error;
      
      setSuppliers(resSup.data || []);
      setPayments(resPay.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ==========================================
  // TÍNH TOÁN CÔNG NỢ (REAL-TIME)
  // ==========================================
  const debtData = useMemo(() => {
    return suppliers.map(sup => {
      // Tổng đã mua (Lấy từ mock_total_purchased hoặc tính từ phiếu nhập kho)
      const totalPurchased = sup.mock_total_purchased || 0;
      
      // Tổng đã thanh toán (Sum từ bảng supplier_payments)
      const totalPaid = payments
        .filter(p => p.supplier_id === sup.supplier_id)
        .reduce((sum, p) => sum + p.amount, 0);
      
      // Còn nợ
      const remainingDebt = totalPurchased - totalPaid;

      // Hạn thanh toán (ngày mua gần nhất + payment_term_days)
      // Giả lập ngày mua gần nhất là 15 ngày trước
      const mockLastPurchaseDate = new Date();
      mockLastPurchaseDate.setDate(mockLastPurchaseDate.getDate() - 15);
      const dueDate = new Date(mockLastPurchaseDate);
      dueDate.setDate(dueDate.getDate() + (sup.payment_term_days || 0));
      
      const today = new Date();
      const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

      return {
        ...sup,
        totalPurchased,
        totalPaid,
        remainingDebt,
        dueDate: dueDate.toISOString(),
        daysUntilDue
      };
    }).filter(s => s.remainingDebt > 0); // Chỉ hiện NCC đang nợ
  }, [suppliers, payments]);

  const filteredData = useMemo(() => {
    return debtData.filter(d => 
      d.supplier_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [debtData, searchTerm]);

  // KPIs
  const kpis = useMemo(() => {
    const totalDebt = filteredData.reduce((sum, d) => sum + d.remainingDebt, 0);
    const overdueDebt = filteredData.filter(d => d.daysUntilDue < 0).reduce((sum, d) => sum + d.remainingDebt, 0);
    const supplierCount = filteredData.length;
    return { totalDebt, overdueDebt, supplierCount };
  }, [filteredData]);

  // Xử lý Thanh toán
  const handlePayment = async () => {
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      return alert('Vui lòng nhập số tiền thanh toán hợp lệ!');
    }
    if (Number(paymentForm.amount) > showPaymentModal.remainingDebt) {
      return alert(`Số tiền thanh toán không được vượt quá số nợ hiện tại (${formatMoney(showPaymentModal.remainingDebt)})`);
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('supplier_payments').insert([{
        supplier_id: showPaymentModal.supplier_id,
        amount: Number(paymentForm.amount),
        payment_date: paymentForm.payment_date,
        payment_method: paymentForm.payment_method,
        notes: paymentForm.notes
      }]);
      if (error) throw error;

      alert('Thanh toán thành công!');
      setShowPaymentModal(null);
      setPaymentForm({ amount: '', payment_date: new Date().toISOString().split('T')[0], payment_method: 'BANK_TRANSFER', notes: '' });
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Render Lịch sử thanh toán của 1 NCC
  const supplierHistory = useMemo(() => {
    if (!showHistoryModal) return [];
    return payments.filter(p => p.supplier_id === showHistoryModal.supplier_id);
  }, [showHistoryModal, payments]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CreditCard className="w-7 h-7 text-blue-600" /> Đối soát Công nợ
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý thanh toán và công nợ Nhà cung cấp</p>
        </div>
        <button onClick={fetchData} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex items-center justify-between">
            Tổng nợ hiện tại <Wallet className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">{formatMoney(kpis.totalDebt)}</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-red-600 uppercase flex items-center justify-between">
            Nợ quá hạn <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-black text-red-700 mt-1">{formatMoney(kpis.overdueDebt)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex items-center justify-between">
            NCC đang nợ <Landmark className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">{kpis.supplierCount} <span className="text-sm font-normal">đối tác</span></div>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm tên nhà cung cấp..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* BẢNG CÔNG NỢ */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Nhà cung cấp</th>
                <th className="px-4 py-3 font-semibold text-right">Tổng mua</th>
                <th className="px-4 py-3 font-semibold text-right text-emerald-400">Đã thanh toán</th>
                <th className="px-4 py-3 font-semibold text-right text-rose-400">Còn nợ</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn thanh toán</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map(sup => {
                const isOverdue = sup.daysUntilDue < 0;
                const isDueSoon = sup.daysUntilDue >= 0 && sup.daysUntilDue <= 3;
                
                return (
                  <tr key={sup.supplier_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{sup.supplier_name}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-600">{formatMoney(sup.totalPurchased)}</td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatMoney(sup.totalPaid)}</td>
                    <td className="px-4 py-3 text-right font-black text-rose-600 text-base">{formatMoney(sup.remainingDebt)}</td>
                    <td className="px-4 py-3 text-center text-slate-600">
                      {formatDate(sup.dueDate)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-md">
                          <AlertTriangle className="w-3.5 h-3.5" /> Quá hạn {Math.abs(sup.daysUntilDue)} ngày
                        </span>
                      ) : isDueSoon ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md">
                          Sắp đến hạn ({sup.daysUntilDue} ngày)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                          <CheckCircle className="w-3.5 h-3.5" /> Trong hạn ({sup.daysUntilDue} ngày)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setShowHistoryModal(sup)}
                          className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold transition"
                        >
                          Lịch sử
                        </button>
                        <button 
                          onClick={() => { setShowPaymentModal(sup); setPaymentForm({...paymentForm, amount: sup.remainingDebt.toString()}); }}
                          className="px-2.5 py-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded text-xs font-bold transition flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Trả tiền
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredData.length === 0 && !loading && (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-500 italic">
                    Không có nhà cung cấp nào đang nợ.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==========================================
          MODAL: THANH TOÁN
      ========================================== */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Wallet className="w-5 h-5 text-emerald-400"/> Thanh toán NCC</h3>
              <button onClick={() => setShowPaymentModal(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="text-sm text-slate-500">Nhà cung cấp:</div>
                <div className="font-bold text-slate-800 text-lg">{showPaymentModal.supplier_name}</div>
                <div className="flex justify-between mt-2 pt-2 border-t border-slate-200">
                  <span className="text-sm text-slate-500">Đang nợ:</span>
                  <span className="font-bold text-rose-600">{formatMoney(showPaymentModal.remainingDebt)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tiền thanh toán</label>
                <input 
                  type="number" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xl font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  value={paymentForm.amount}
                  onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày thanh toán</label>
                  <input 
                    type="date" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    value={paymentForm.payment_date}
                    onChange={e => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phương thức</label>
                  <select 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={paymentForm.payment_method}
                    onChange={e => setPaymentForm({...paymentForm, payment_method: e.target.value})}
                  >
                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                    <option value="CASH">Tiền mặt</option>
                    <option value="CHEQUE">Séc</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <textarea 
                  rows="2" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="VD: Thanh toán đợt 1..."
                  value={paymentForm.notes}
                  onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})}
                ></textarea>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowPaymentModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handlePayment} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận thu chi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: LỊCH SỬ THANH TOÁN
      ========================================== */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><TrendingDown className="w-5 h-5 text-emerald-400"/> Lịch sử thanh toán</h3>
              <button onClick={() => setShowHistoryModal(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto">
              <div className="mb-4">
                <div className="text-sm text-slate-500">Nhà cung cấp:</div>
                <div className="font-bold text-slate-800 text-lg">{showHistoryModal.supplier_name}</div>
              </div>

              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Ngày</th>
                    <th className="px-3 py-2 font-semibold">Phương thức</th>
                    <th className="px-3 py-2 font-semibold">Ghi chú</th>
                    <th className="px-3 py-2 font-semibold text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supplierHistory.map(pay => (
                    <tr key={pay.payment_id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-medium">{formatDate(pay.payment_date)}</td>
                      <td className="px-3 py-2">
                        {pay.payment_method === 'BANK_TRANSFER' ? 'Chuyển khoản' : pay.payment_method === 'CASH' ? 'Tiền mặt' : 'Séc'}
                      </td>
                      <td className="px-3 py-2 text-slate-500 italic max-w-[200px] truncate">{pay.notes || '-'}</td>
                      <td className="px-3 py-2 text-right font-bold text-emerald-600">{formatMoney(pay.amount)}</td>
                    </tr>
                  ))}
                  {supplierHistory.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-3 py-6 text-center text-slate-500 italic">Chưa có giao dịch thanh toán nào.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="p-4 border-t bg-slate-50 shrink-0 text-right">
              <button onClick={() => setShowHistoryModal(null)} className="px-6 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 shadow-sm transition">Đóng</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
````

## File: src/features/dishes/DishBOManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import { ChefHat, Plus, Search, Edit2, Trash2, X, Save, Calculator, Utensils, Coffee, Soup, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const DISH_TYPES = {
  COM: { label: 'Cơm', icon: Utensils, color: 'text-orange-600 bg-orange-100' },
  PHO: { label: 'Phở', icon: Soup, color: 'text-blue-600 bg-blue-100' },
  BUN: { label: 'Bún', icon: Utensils, color: 'text-emerald-600 bg-emerald-100' },
  CHAO: { label: 'Cháo', icon: Soup, color: 'text-amber-600 bg-amber-100' },
  CAFE: { label: 'Cafe', icon: Coffee, color: 'text-rose-600 bg-rose-100' },
};

export default function DishBOManager() {
  const [dishes, setDishes] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [bomDetails, setBomDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDishModal, setShowDishModal] = useState(false);
  const [showBOMModal, setShowBOMModal] = useState(null);
  const [editingDishId, setEditingDishId] = useState(null);
  const [dishForm, setDishForm] = useState({ dish_name: '', dish_type: 'COM', selling_price: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resDishes, resIng, resBom] = await Promise.all([
        supabase.from('dishes').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*'),
        supabase.from('dish_bom_details').select('*')
      ]);
      if (resDishes.error) throw resDishes.error;
      if (resIng.error) throw resIng.error;
      if (resBom.error) throw resBom.error;
      
      setDishes(resDishes.data || []);
      setIngredients(resIng.data || []);
      setBomDetails(resBom.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredDishes = useMemo(() => {
    return dishes.filter(d => d.dish_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [dishes, searchTerm]);

  const getFoodCost = (dishId) => {
    return bomDetails.filter(b => b.dish_id === dishId).reduce((total, bom) => {
      const ing = ingredients.find(i => i.ingredient_id === bom.ingredient_id);
      return total + (ing ? (ing.standard_price * bom.quantity) : 0);
    }, 0);
  };

  // LƯU MÓN ĂN (Có bắt lỗi chi tiết)
  const handleSaveDish = async () => {
    if (!dishForm.dish_name || !dishForm.selling_price) return alert('Vui lòng nhập Tên và Giá bán!');
    
    const payload = { 
      dish_name: dishForm.dish_name,
      dish_type: dishForm.dish_type,
      selling_price: Number(dishForm.selling_price),
      status: 'ACTIVE'
    };
    
    try {
      if (editingDishId) {
        const { error } = await supabase.from('dishes').update(payload).eq('dish_id', editingDishId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dishes').insert([payload]);
        if (error) throw error;
      }
      setShowDishModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi Supabase (Không thể lưu món): " + err.message);
      console.error(err);
    }
  };

  const handleDeleteDish = async (id) => {
    if (window.confirm('Xóa món ăn này và toàn bộ định mức của nó?')) {
      try {
        const { error } = await supabase.from('dishes').delete().eq('dish_id', id);
        if (error) throw error;
        fetchData();
      } catch (err) {
        alert("Lỗi khi xóa món: " + err.message);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ChefHat className="w-7 h-7 text-blue-600" /> Quản lý Món ăn & BOM</h1>
          <p className="text-slate-500 text-sm mt-1">Thiết lập công thức & Tính giá vốn (Food Cost)</p>
        </div>
        <button onClick={() => { setDishForm({ dish_name: '', dish_type: 'COM', selling_price: '' }); setEditingDishId(null); setShowDishModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 shadow-sm">
          <Plus className="w-4 h-4" /> Thêm Món ăn
        </button>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên món ăn..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* DANH SÁCH MÓN */}
      {loading ? (
        <div className="text-center py-20 text-slate-500"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2"/> Đang tải...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDishes.map(dish => {
            const type = DISH_TYPES[dish.dish_type] || DISH_TYPES.COM;
            const Icon = type.icon;
            const foodCost = getFoodCost(dish.dish_id);
            const profit = dish.selling_price - foodCost;
            
            return (
              <div key={dish.dish_id} className="bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mb-1 ${type.color}`}><Icon className="w-3 h-3" /> {type.label}</span>
                    <h3 className="font-bold text-lg text-slate-800">{dish.dish_name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setDishForm(dish); setEditingDishId(dish.dish_id); setShowDishModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={() => handleDeleteDish(dish.dish_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-3 mb-4 text-sm space-y-1.5 border">
                  <div className="flex justify-between"><span className="text-slate-500">Giá bán:</span><span className="font-bold text-blue-600">{formatMoney(dish.selling_price)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Giá vốn:</span><span className="font-bold text-rose-600">{formatMoney(foodCost)}</span></div>
                  <div className="flex justify-between border-t pt-1 mt-1"><span className="text-slate-500 font-semibold">Lãi gộp:</span><span className={`font-bold ${profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatMoney(profit)}</span></div>
                </div>

                <button onClick={() => setShowBOMModal(dish)} className="w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-200 hover:bg-blue-100 flex justify-center gap-2 transition">
                  <Calculator className="w-4 h-4" /> Định mức BOM
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL THÊM/SỬA MÓN */}
      {showDishModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white rounded-t-xl">
              <h3 className="font-bold flex items-center gap-2"><ChefHat className="w-5 h-5 text-blue-400"/> {editingDishId ? 'Sửa Món ăn' : 'Thêm Món ăn'}</h3>
              <button onClick={() => setShowDishModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên Món ăn</label>
                <input type="text" className={INPUT_CLS} value={dishForm.dish_name} onChange={e => setDishForm({...dishForm, dish_name: e.target.value})} placeholder="VD: Cơm sườn nướng" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Loại món</label>
                  <select className={INPUT_CLS} value={dishForm.dish_type} onChange={e => setDishForm({...dishForm, dish_type: e.target.value})}>
                    {Object.entries(DISH_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input type="number" className={INPUT_CLS} value={dishForm.selling_price} onChange={e => setDishForm({...dishForm, selling_price: e.target.value})} placeholder="VD: 45000" />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 rounded-b-xl">
              <button onClick={() => setShowDishModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSaveDish} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Lưu</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BOM */}
      {showBOMModal && (
        <BOMModal dish={showBOMModal} ingredients={ingredients} bomDetails={bomDetails} getFoodCost={getFoodCost} onClose={() => setShowBOMModal(null)} onRefresh={fetchData} />
      )}
    </div>
  );
}

// ==========================================
// COMPONENT CON: BOM MODAL
// ==========================================
function BOMModal({ dish, ingredients, bomDetails, getFoodCost, onClose, onRefresh }) {
  const [bomForm, setBomForm] = useState({ ingredient_id: '', quantity: '' });
  const [isSaving, setIsSaving] = useState(false);

  // THÊM BOM (Có bắt lỗi chi tiết)
  const handleAddBOM = async () => {
    if (!bomForm.ingredient_id || !bomForm.quantity) return alert('Vui lòng chọn nguyên liệu và nhập số lượng!');
    
    setIsSaving(true);
    try {
      const existing = bomDetails.find(b => b.dish_id === dish.dish_id && b.ingredient_id === bomForm.ingredient_id);
      
      if (existing) {
        const { error } = await supabase.from('dish_bom_details').update({ quantity: existing.quantity + Number(bomForm.quantity) }).eq('bom_id', existing.bom_id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dish_bom_details').insert([{ dish_id: dish.dish_id, ingredient_id: bomForm.ingredient_id, quantity: Number(bomForm.quantity) }]);
        if (error) throw error;
      }
      
      setBomForm({ ingredient_id: '', quantity: '' });
      onRefresh();
    } catch (err) {
      alert("Lỗi Supabase (Không thể thêm BOM): " + err.message);
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // XÓA BOM (Có bắt lỗi)
  const handleDeleteBOM = async (bomId) => {
    if(!window.confirm('Xóa nguyên liệu này khỏi định mức?')) return;
    try {
      const { error } = await supabase.from('dish_bom_details').delete().eq('bom_id', bomId);
      if (error) throw error;
      onRefresh();
    } catch (err) {
      alert("Lỗi khi xóa BOM: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
          <div>
            <h3 className="font-bold flex items-center gap-2"><Calculator className="w-5 h-5 text-emerald-400"/> Định mức nguyên liệu</h3>
            <p className="text-xs text-slate-400 mt-0.5">Món: {dish.dish_name}</p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5"/></button>
        </div>
        
        <div className="p-5">
          <div className="flex gap-2 items-end mb-6 bg-slate-50 p-3 rounded-lg border">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nguyên liệu</label>
              <select className={INPUT_CLS} value={bomForm.ingredient_id} onChange={e => setBomForm({...bomForm, ingredient_id: e.target.value})}>
                <option value="">-- Chọn --</option>
                {ingredients.map(ing => <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name} ({ing.unit}) - {formatMoney(ing.standard_price)}</option>)}
              </select>
            </div>
            <div className="w-32">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số lượng</label>
              <input type="number" step="0.01" className={INPUT_CLS} value={bomForm.quantity} onChange={e => setBomForm({...bomForm, quantity: e.target.value})} placeholder="VD: 0.2" />
            </div>
            <button onClick={handleAddBOM} disabled={isSaving} className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg h-[38px] flex items-center gap-1 hover:bg-emerald-700 disabled:opacity-50">
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Plus className="w-4 h-4"/>} Thêm
            </button>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Nguyên liệu</th>
                <th className="px-3 py-2 font-semibold text-right">Đơn giá</th>
                <th className="px-3 py-2 font-semibold text-center">Định lượng</th>
                <th className="px-3 py-2 font-semibold text-right">Thành tiền</th>
                <th className="px-3 py-2 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bomDetails.filter(b => b.dish_id === dish.dish_id).map(bom => {
                const ing = ingredients.find(i => i.ingredient_id === bom.ingredient_id);
                if (!ing) return null;
                return (
                  <tr key={bom.bom_id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium">{ing.item_name}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{formatMoney(ing.standard_price)} / {ing.unit}</td>
                    <td className="px-3 py-2 text-center font-bold text-blue-600">{bom.quantity} {ing.unit}</td>
                    <td className="px-3 py-2 text-right font-bold">{formatMoney(ing.standard_price * bom.quantity)}</td>
                    <td className="px-3 py-2 text-center"><button onClick={() => handleDeleteBOM(bom.bom_id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4"/></button></td>
                  </tr>
                );
              })}
              {bomDetails.filter(b => b.dish_id === dish.dish_id).length === 0 && (
                <tr><td colSpan="5" className="text-center py-6 text-slate-400 italic">Chưa có định mức nguyên liệu.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
          <div className="font-bold text-slate-600">Tổng giá vốn (Food Cost):</div>
          <div className="text-xl font-black text-rose-600">{formatMoney(getFoodCost(dish.dish_id))}</div>
        </div>
      </div>
    </div>
  );
}
````

## File: src/features/documents/DocumentManager.jsx
````javascript
import { useState } from 'react';
import { UploadCloud, FileText, FileSpreadsheet, Image as ImageIcon, File, Search, Download, Trash2, Eye } from 'lucide-react';

const mockFiles = [
  { id: '1', name: 'Bieu_mau_kiem_tra_ATTP_2026.docx', type: 'doc', size: '2.4 MB', date: '01/11/2026', uploader: 'Ban Quản lý' },
  { id: '2', name: 'Bang_quy_tac_xu_phat_nhan_vien.xlsx', type: 'xls', size: '1.1 MB', date: '30/10/2026', uploader: 'Phòng Nhân sự' },
  { id: '3', name: 'So_do_nha_bep_Ham_B1.pdf', type: 'pdf', size: '5.6 MB', date: '28/10/2026', uploader: 'Kỹ thuật' },
  { id: '4', name: 'Hinh_anh_mau_luu_thuc_pham_24h.jpg', type: 'img', size: '3.2 MB', date: '25/10/2026', uploader: 'Bếp trưởng' },
  { id: '5', name: 'Hop_dong_nguyen_lieu_thang_11.pdf', type: 'pdf', size: '8.1 MB', date: '24/10/2026', uploader: 'Thu mua' },
];

const getFileIcon = (type) => {
  switch (type) {
    case 'doc': return <FileText className="text-blue-600" size={24} />;
    case 'xls': return <FileSpreadsheet className="text-emerald-600" size={24} />;
    case 'pdf': return <File className="text-red-600" size={24} />;
    case 'img': return <ImageIcon className="text-purple-600" size={24} />;
    default: return <File className="text-slate-600" size={24} />;
  }
};

export default function DocumentManager() {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Kho Tài liệu & Biểu mẫu</h1>
        <p className="text-sm text-slate-500 mt-1">Lưu trữ tập trung các file Word, Excel, PDF, Hình ảnh, Chứng từ...</p>
      </div>

      {/* VÙNG KÉO THẢ UPLOAD */}
      <div 
        className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center transition-all bg-white
          ${isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); alert('Đã nhận file! (Chức năng upload đang phát triển)'); }}
      >
        <div className="bg-emerald-100 p-4 rounded-full mb-4">
          <UploadCloud size={40} className="text-emerald-600" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Kéo thả file vào đây để tải lên</h3>
        <p className="text-slate-500 mb-6 text-sm">Hỗ trợ Word, Excel, PowerPoint, PDF, JPG, PNG, ZIP...</p>
        <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-sm transition">
          Hoặc Chọn file từ máy tính
        </button>
      </div>

      {/* DANH SÁCH TÀI LIỆU */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h2 className="font-bold text-slate-800">Tất cả Tài liệu ({mockFiles.length})</h2>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Tìm tên file..." className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 text-xs border-b">
              <tr>
                <th className="p-4">Tên Tài liệu</th>
                <th className="p-4 text-center">Dung lượng</th>
                <th className="p-4 text-center">Ngày tải lên</th>
                <th className="p-4">Người tải</th>
                <th className="p-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {mockFiles.map(file => (
                <tr key={file.id} className="border-b border-slate-100 hover:bg-slate-50 transition group">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg">{getFileIcon(file.type)}</div>
                      <span className="font-bold text-slate-700">{file.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center text-slate-500 font-medium">{file.size}</td>
                  <td className="p-4 text-center text-slate-500">{file.date}</td>
                  <td className="p-4 text-slate-600 font-medium">{file.uploader}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition">
                      <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Xem trước"><Eye size={18} /></button>
                      <button className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg" title="Tải xuống"><Download size={18} /></button>
                      <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Xóa"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
````

## File: src/features/drinks/DrinkRecipeManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  Coffee, Plus, Search, Edit2, Trash2, X, Save,
  Calculator, ListPlus, RefreshCw, AlertCircle, CupSoda, Citrus
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

const CATEGORIES = {
  COFFEE: { label: 'Cà phê', icon: Coffee, color: 'text-amber-700 bg-amber-100' },
  TEA: { label: 'Trà trái cây', icon: CupSoda, color: 'text-emerald-700 bg-emerald-100' },
  JUICE: { label: 'Nước ép', icon: Citrus, color: 'text-orange-700 bg-orange-100' },
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function DrinkRecipeManager() {
  const { ingredientPrices } = useERP(); // KẾT NỐI VỚI ERP CONTEXT

  const [drinks, setDrinks] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDrinkModal, setShowDrinkModal] = useState(false);
  const [showRecipeModal, setShowRecipeModal] = useState(null); // Chứa object drink
  const [editingId, setEditingId] = useState(null);
  
  // Form State
  const [drinkForm, setDrinkForm] = useState({ drink_name: '', category: 'COFFEE', selling_price: '' });
  const [recipeForm, setRecipeForm] = useState({ ingredient_key: '', quantity: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resDrinks, resRecipes] = await Promise.all([
        supabase.from('drinks').select('*').order('created_at', { ascending: false }),
        supabase.from('drink_recipes').select('*')
      ]);
      if (resDrinks.error) throw resDrinks.error;
      if (resRecipes.error) throw resRecipes.error;
      setDrinks(resDrinks.data || []);
      setRecipes(resRecipes.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Lọc danh sách
  const filteredDrinks = useMemo(() => {
    return drinks.filter(d => d.drink_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [drinks, searchTerm]);

  // ==========================================
  // TÍNH GIÁ VỐN (Dựa trên ERPContext)
  // ==========================================
  const calculateCost = (drinkId) => {
    const drinkRecipes = recipes.filter(r => r.drink_id === drinkId);
    return drinkRecipes.reduce((total, recipe) => {
      const ing = ingredientPrices[recipe.ingredient_key];
      if (!ing) return total;
      
      // Quy đổi đơn vị: Nếu giá tính theo kg/lon, nhưng số lượng nhập là gram/ml
      let factor = 1;
      if (ing.unit === 'kg') factor = 1000; // VD: 20g cafe = 20/1000 kg
      if (ing.unit === 'lon') factor = 380; // VD: 30g sữa đặc = 30/380 lon (giả định lon 380g)
      
      const cost = (recipe.quantity / factor) * ing.price;
      return total + cost;
    }, 0);
  };

  // ==========================================
  // ACTIONS
  // ==========================================
  const handleSaveDrink = async () => {
    if (!drinkForm.drink_name || !drinkForm.selling_price) return alert('Vui lòng nhập Tên và Giá bán!');
    
    setSaving(true);
    try {
      const payload = { ...drinkForm, selling_price: Number(drinkForm.selling_price) };
      if (editingId) {
        await supabase.from('drinks').update(payload).eq('drink_id', editingId);
      } else {
        await supabase.from('drinks').insert([payload]);
      }
      setShowDrinkModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRecipe = async () => {
    if (!recipeForm.ingredient_key || !recipeForm.quantity) return alert('Chọn nguyên liệu và nhập số lượng!');
    
    setSaving(true);
    try {
      // Kiểm tra xem nguyên liệu đã có trong công thức chưa
      const existing = recipes.find(r => r.drink_id === showRecipeModal.drink_id && r.ingredient_key === recipeForm.ingredient_key);
      
      if (existing) {
        await supabase.from('drink_recipes').update({ quantity: existing.quantity + Number(recipeForm.quantity) }).eq('recipe_id', existing.recipe_id);
      } else {
        await supabase.from('drink_recipes').insert([{ 
          drink_id: showRecipeModal.drink_id, 
          ingredient_key: recipeForm.ingredient_key, 
          quantity: Number(recipeForm.quantity) 
        }]);
      }
      setRecipeForm({ ingredient_key: '', quantity: '' });
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecipe = async (recipeId) => {
    if(!window.confirm('Xóa nguyên liệu này khỏi công thức?')) return;
    await supabase.from('drink_recipes').delete().eq('recipe_id', recipeId);
    fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Coffee className="w-7 h-7 text-blue-600" /> Đồ uống & Pha chế
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý công thức (BOM) và tính giá vốn cho từng ly nước</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => { setDrinkForm({ drink_name: '', category: 'COFFEE', selling_price: '' }); setEditingId(null); setShowDrinkModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Đồ uống
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên đồ uống..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* DANH SÁCH ĐỒ UỐNG */}
      {loading ? (
        <div className="text-center py-20 text-slate-500"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2"/> Đang tải dữ liệu...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDrinks.map(drink => {
            const cat = CATEGORIES[drink.category] || CATEGORIES.COFFEE;
            const Icon = cat.icon;
            const cost = calculateCost(drink.drink_id);
            const profit = drink.selling_price - cost;
            const margin = drink.selling_price > 0 ? (profit / drink.selling_price) * 100 : 0;

            return (
              <div key={drink.drink_id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mb-2 ${cat.color}`}>
                      <Icon className="w-3 h-3" /> {cat.label}
                    </span>
                    <h3 className="font-bold text-lg text-slate-800 leading-tight">{drink.drink_name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setDrinkForm(drink); setEditingId(drink.drink_id); setShowDrinkModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={async () => { if(window.confirm('Xóa đồ uống?')) { await supabase.from('drinks').delete().eq('drink_id', drink.drink_id); fetchData(); } }} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-3 mb-4 space-y-2 border border-slate-100">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Giá bán:</span>
                    <span className="font-bold text-blue-600">{formatMoney(drink.selling_price)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Giá vốn (COGS):</span>
                    <span className="font-bold text-rose-600">{formatMoney(cost)}</span>
                  </div>
                  <div className="flex justify-between text-sm border-t border-slate-200 pt-2 mt-1">
                    <span className="text-slate-500 font-semibold">Lãi gộp:</span>
                    <span className={`font-bold ${profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatMoney(profit)} <span className="text-xs font-normal">({margin.toFixed(1)}%)</span>
                    </span>
                  </div>
                </div>

                <button onClick={() => setShowRecipeModal(drink)} className="w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-200 hover:bg-blue-100 transition flex items-center justify-center gap-2">
                  <Calculator className="w-4 h-4" /> Quản lý Công thức
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL THÊM/SỬA ĐỒ UỐNG */}
      {showDrinkModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Coffee className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Đồ uống' : 'Thêm Đồ uống'}</h3>
              <button onClick={() => setShowDrinkModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên đồ uống</label>
                <input type="text" className={INPUT_CLS} value={drinkForm.drink_name} onChange={e => setDrinkForm({...drinkForm, drink_name: e.target.value})} placeholder="VD: Cà phê sữa đá" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                  <select className={INPUT_CLS} value={drinkForm.category} onChange={e => setDrinkForm({...drinkForm, category: e.target.value})}>
                    {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input type="number" className={INPUT_CLS} value={drinkForm.selling_price} onChange={e => setDrinkForm({...drinkForm, selling_price: e.target.value})} placeholder="VD: 25000" />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowDrinkModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSaveDrink} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL QUẢN LÝ CÔNG THỨC (BOM) */}
      {showRecipeModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <div>
                <h3 className="font-bold flex items-center gap-2"><ListPlus className="w-5 h-5 text-emerald-400"/> Công thức pha chế</h3>
                <p className="text-xs text-slate-400 mt-0.5">Món: {showRecipeModal.drink_name}</p>
              </div>
              <button onClick={() => setShowRecipeModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5">
              {/* Form thêm nguyên liệu */}
              <div className="flex gap-2 items-end mb-6 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn nguyên liệu (Từ kho ERP)</label>
                  <select className={INPUT_CLS} value={recipeForm.ingredient_key} onChange={e => setRecipeForm({...recipeForm, ingredient_key: e.target.value})}>
                    <option value="">-- Chọn --</option>
                    {Object.entries(ingredientPrices)
                      .filter(([k]) => ['cafe_hat', 'sua_dac', 'tra_tui_loc', 'dao_ngam', 'cam_tuoi', 'duong', 'da_vien'].includes(k))
                      .map(([key, ing]) => (
                        <option key={key} value={key}>{ing.name} ({formatMoney(ing.price)}/{ing.unit})</option>
                    ))}
                  </select>
                </div>
                <div className="w-32">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Định lượng</label>
                  <input type="number" step="0.1" className={INPUT_CLS} value={recipeForm.quantity} onChange={e => setRecipeForm({...recipeForm, quantity: e.target.value})} placeholder="VD: 20" />
                </div>
                <button onClick={handleAddRecipe} disabled={saving} className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg h-[38px] flex items-center gap-1 hover:bg-emerald-700">
                  <Plus className="w-4 h-4"/> Thêm
                </button>
              </div>

              {/* Bảng công thức */}
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 border-b text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Nguyên liệu</th>
                    <th className="px-3 py-2 font-semibold text-right">Đơn giá</th>
                    <th className="px-3 py-2 font-semibold text-center">Định lượng</th>
                    <th className="px-3 py-2 font-semibold text-right">Thành tiền</th>
                    <th className="px-3 py-2 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {recipes.filter(r => r.drink_id === showRecipeModal.drink_id).map(recipe => {
                    const ing = ingredientPrices[recipe.ingredient_key];
                    if (!ing) return null;
                    
                    let factor = 1;
                    if (ing.unit === 'kg') factor = 1000;
                    if (ing.unit === 'lon') factor = 380;
                    const lineCost = (recipe.quantity / factor) * ing.price;

                    return (
                      <tr key={recipe.recipe_id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{ing.name}</td>
                        <td className="px-3 py-2 text-right text-slate-600">{formatMoney(ing.price)} / {ing.unit}</td>
                        <td className="px-3 py-2 text-center font-bold text-blue-600">
                          {recipe.quantity} {ing.unit === 'kg' ? 'g' : ing.unit === 'lon' ? 'g' : 'ml'}
                        </td>
                        <td className="px-3 py-2 text-right font-bold">{formatMoney(lineCost)}</td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDeleteRecipe(recipe.recipe_id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4"/></button>
                        </td>
                      </tr>
                    );
                  })}
                  {recipes.filter(r => r.drink_id === showRecipeModal.drink_id).length === 0 && (
                    <tr><td colSpan="5" className="text-center py-6 text-slate-400 italic">Chưa có công thức nào.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
              <div className="font-bold text-slate-600">Tổng giá vốn (COGS):</div>
              <div className="text-xl font-black text-rose-600">{formatMoney(calculateCost(showRecipeModal.drink_id))}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/finance/FinanceControlSuite.jsx
````javascript
import React, { useState, useMemo } from 'react';
import { PieChart, TrendingUp, TrendingDown, DollarSign, Calculator, AlertTriangle, RefreshCw } from 'lucide-react';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

// Giả lập số lượng bán ra của từng món trong ngày (từ POS)
const MOCK_SALES = [
  { dishId: 'M01', qty: 350 }, // Thịt nạc vai
  { dishId: 'M03', qty: 200 }, // Thịt ba chỉ
  { dishId: 'M04', qty: 150 }, // Bò xào
  { dishId: 'M05', qty: 300 }, // Cá basa
];

// Định mức nguyên liệu (BOM) cho 1 suất
const BOM = {
  M01: [{ ing: 'thit_nac', qty: 0.05 }, { ing: 'gia_vi', qty: 0.01 }],
  M03: [{ ing: 'thit_ba_chi', qty: 0.04 }, { ing: 'gia_vi', qty: 0.01 }],
  M04: [{ ing: 'bo', qty: 0.04 }, { ing: 'gia_vi', qty: 0.01 }],
  M05: [{ ing: 'ca', qty: 0.07 }, { ing: 'gia_vi', qty: 0.01 }],
};

const MOCK_OPEX = {
  salary: 15000000, // Lương nhân viên
  electricity: 2500000, // Điện
  water: 800000, // Nước
  gas: 1200000, // Gas
};

const PRICE_PER_SUAT = 40000; // Giá bán 40k/suất

export default function FinanceControlSuite() {
  const { ingredientPrices, updateIngredientPrice } = useERP();
  const [activeTab, setActiveTab] = useState('PL'); // PL | COST

  // Hàm tính COGS (Giá vốn hàng bán) động dựa trên giá hiện tại
  const calculateCOGS = () => {
    let totalCOGS = 0;
    MOCK_SALES.forEach(sale => {
      const dishBom = BOM[sale.dishId] || [];
      let dishCost = 0;
      
      dishBom.forEach(item => {
        const ingPrice = ingredientPrices[item.ing]?.price || 0;
        dishCost += ingPrice * item.qty;
      });
      
      totalCOGS += dishCost * sale.qty;
    });
    return totalCOGS;
  };

  const totalRevenue = MOCK_SALES.reduce((sum, sale) => sum + (sale.qty * PRICE_PER_SUAT), 0);
  const totalCOGS = calculateCOGS();
  const totalOpex = Object.values(MOCK_OPEX).reduce((sum, val) => sum + val, 0);
  const netProfit = totalRevenue - totalCOGS - totalOpex;
  const profitMargin = (netProfit / totalRevenue) * 100;

  // Tính lại tự động mỗi khi ingredientPrices thay đổi
  const kpis = useMemo(() => {
    return { totalRevenue, totalCOGS, totalOpex, netProfit, profitMargin };
  }, [ingredientPrices]);

  const handlePriceChange = (ingId, newPrice) => {
    updateIngredientPrice(ingId, newPrice);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <PieChart className="w-7 h-7 text-blue-600" /> Tài chính & Báo cáo P&L
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Phân tích Lãi/Lỗ Real-time (Tự động nhảy số khi giá nguyên liệu thay đổi)</p>
        </div>
        <div className="flex bg-slate-200 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab('PL')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition ${activeTab === 'PL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Báo cáo P&L
          </button>
          <button 
            onClick={() => setActiveTab('COST')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition ${activeTab === 'COST' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Giả lập Food Cost
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Doanh thu</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{formatMoney(kpis.totalRevenue)}</div>
        </div>
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-rose-600 uppercase">Giá vốn (COGS)</div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{formatMoney(kpis.totalCOGS)}</div>
          <div className="text-xs text-rose-500 mt-1">Tỷ lệ: {((kpis.totalCOGS / kpis.totalRevenue) * 100).toFixed(1)}%</div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-600 uppercase">Chi phí vận hành (OPEX)</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{formatMoney(kpis.totalOpex)}</div>
        </div>
        <div className={`rounded-xl border p-4 shadow-sm ${kpis.netProfit > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          <div className={`text-xs font-bold uppercase ${kpis.netProfit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>Lợi nhuận ròng</div>
          <div className={`text-2xl font-bold mt-1 ${kpis.netProfit > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            {formatMoney(kpis.netProfit)}
          </div>
          <div className="text-xs mt-1 font-medium">Biên LN: {kpis.profitMargin.toFixed(1)}%</div>
        </div>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'PL' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Hạng mục</th>
                <th className="px-4 py-3 font-semibold text-right">Số tiền</th>
                <th className="px-4 py-3 font-semibold text-right">Tỷ lệ / Doanh thu</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-blue-50/30">
                <td className="px-4 py-3 font-bold text-slate-800">1. Tổng Doanh Thu</td>
                <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(kpis.totalRevenue)}</td>
                <td className="px-4 py-3 text-right font-medium">100%</td>
                <td className="px-4 py-3 text-slate-500 text-xs">Từ POS bán suất ăn</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-rose-700">2. Giá vốn hàng bán (COGS)</td>
                <td className="px-4 py-3 text-right font-bold text-rose-600">-{formatMoney(kpis.totalCOGS)}</td>
                <td className="px-4 py-3 text-right font-medium text-rose-600">{((kpis.totalCOGS / kpis.totalRevenue) * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-500 text-xs">Tự động tính từ BOM & Giá NCC</td>
              </tr>
              <tr className="bg-emerald-50/30">
                <td className="px-4 py-3 font-bold text-slate-800">3. Lợi nhuận gộp (Gross Profit)</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-600">{formatMoney(kpis.totalRevenue - kpis.totalCOGS)}</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-600">{(((kpis.totalRevenue - kpis.totalCOGS) / kpis.totalRevenue) * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-500 text-xs"></td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-amber-700">4. Chi phí vận hành (OPEX)</td>
                <td className="px-4 py-3 text-right font-bold text-amber-600">-{formatMoney(kpis.totalOpex)}</td>
                <td className="px-4 py-3 text-right font-medium text-amber-600">{((kpis.totalOpex / kpis.totalRevenue) * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-500 text-xs">Lương, Điện, Nước, Gas</td>
              </tr>
              <tr className="bg-slate-800 text-white">
                <td className="px-4 py-4 font-black text-lg">5. LỢI NHUẬN RÒNG (Net Profit)</td>
                <td className="px-4 py-4 text-right font-black text-lg text-emerald-400">{formatMoney(kpis.netProfit)}</td>
                <td className="px-4 py-4 text-right font-black text-emerald-400">{kpis.profitMargin.toFixed(1)}%</td>
                <td className="px-4 py-4 text-slate-400 text-xs">Dòng tiền cuối cùng</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'COST' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-800">Giả lập giá mua nguyên liệu (Real-time P&L update)</h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 border-b">
              <tr>
                <th className="px-4 py-3 font-semibold">Nguyên liệu</th>
                <th className="px-4 py-3 font-semibold text-right">Giá mua hiện tại</th>
                <th className="px-4 py-3 font-semibold text-center">Thay đổi giá (Giả lập)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(ingredientPrices).map(([id, ing]) => (
                <tr key={id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{ing.name}</td>
                  <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(ing.price)} / {ing.unit}</td>
                  <td className="px-4 py-3 text-center">
                    <input 
                      type="number" 
                      className="w-32 px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-center outline-none focus:ring-2 focus:ring-blue-500"
                      value={ing.price}
                      onChange={(e) => handlePriceChange(id, e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/inventory/ExpiryWarningManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle, Calendar, Search, RefreshCw,
  ShieldAlert, CheckCircle, Clock, Trash2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};
const getDaysLeft = (expiryStr) => {
  if (!expiryStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryStr);
  return Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
};

export default function ExpiryWarningManager() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState('ALL'); // ALL | DANGER | WARNING
  
  const navigate = useNavigate();

  const fetchInventory = async () => {
    setLoading(true);
    try {
      // Lấy toàn bộ các lô hàng còn tồn trong kho
      const { data, error } = await supabase
        .from('inventory_batches')
        .select('*')
        .gt('qty', 0)
        .order('expiry_date', { ascending: true });
      
      if (error) throw error;
      setInventory(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInventory(); }, []);

  // Tính toán KPIs
  const kpis = useMemo(() => {
    let totalDangerValue = 0;
    let totalWarningValue = 0;
    let dangerCount = 0;
    let warningCount = 0;

    inventory.forEach(item => {
      const daysLeft = getDaysLeft(item.expiry_date);
      const val = item.qty * item.cost;
      
      if (daysLeft <= 3) {
        dangerCount++;
        totalDangerValue += val;
      } else if (daysLeft <= 7) {
        warningCount++;
        totalWarningValue += val;
      }
    });

    return { dangerCount, totalDangerValue, warningCount, totalWarningValue };
  }, [inventory]);

  // Lọc dữ liệu hiển thị
  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.batch_code?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const daysLeft = getDaysLeft(item.expiry_date);
      let matchLevel = true;
      
      if (filterLevel === 'DANGER') matchLevel = daysLeft <= 3;
      if (filterLevel === 'WARNING') matchLevel = daysLeft > 3 && daysLeft <= 7;

      return matchSearch && matchLevel;
    });
  }, [inventory, searchTerm, filterLevel]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="w-7 h-7 text-rose-600" /> Cảnh báo Hạn sử dụng
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý hàng cận Date (FEFO - Hết hạn trước, xuất trước)</p>
        </div>
        <button onClick={fetchInventory} disabled={loading} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Thẻ Cảnh báo đỏ (Dưới 3 ngày) */}
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs font-bold text-red-600 uppercase flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" /> Nguy hiểm (≤ 3 ngày)
              </div>
              <div className="text-3xl font-black text-red-700 mt-1">{kpis.dangerCount} <span className="text-sm font-normal">lô hàng</span></div>
            </div>
            <div className="text-right">
              <div className="text-xs text-red-500 font-semibold uppercase">Giá trị rủi ro</div>
              <div className="text-lg font-bold text-red-700">{formatMoney(kpis.totalDangerValue)}</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-red-600 bg-red-100/50 p-2 rounded border border-red-100">
            ⚠️ Cần ưu tiên nấu hoặc xả hàng giảm giá ngay hôm nay!
          </div>
        </div>

        {/* Thẻ Cảnh báo vàng (4-7 ngày) */}
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs font-bold text-amber-600 uppercase flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" /> Cảnh báo (4 - 7 ngày)
              </div>
              <div className="text-3xl font-black text-amber-700 mt-1">{kpis.warningCount} <span className="text-sm font-normal">lô hàng</span></div>
            </div>
            <div className="text-right">
              <div className="text-xs text-amber-500 font-semibold uppercase">Giá trị tồn</div>
              <div className="text-lg font-bold text-amber-700">{formatMoney(kpis.totalWarningValue)}</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-amber-600 bg-amber-100/50 p-2 rounded border border-amber-100">
            💡 Lên kế hoạch đưa vào thực đơn tuần này để giải phóng kho.
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => setFilterLevel('ALL')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${filterLevel === 'ALL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Tất cả</button>
          <button onClick={() => setFilterLevel('DANGER')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${filterLevel === 'DANGER' ? 'bg-white shadow-sm text-red-600' : 'text-slate-500'}`}>Nguy hiểm</button>
          <button onClick={() => setFilterLevel('WARNING')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${filterLevel === 'WARNING' ? 'bg-white shadow-sm text-amber-600' : 'text-slate-500'}`}>Cảnh báo</button>
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm tên hàng hoặc Mã lô..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Tên hàng / Mã lô</th>
                <th className="px-4 py-3 font-semibold">Vị trí</th>
                <th className="px-4 py-3 font-semibold text-right">Số lượng tồn</th>
                <th className="px-4 py-3 font-semibold text-right">Giá trị</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn sử dụng</th>
                <th className="px-4 py-3 font-semibold text-center">Còn lại</th>
                <th className="px-4 py-3 font-semibold text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredInventory.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Không có mặt hàng nào sắp hết hạn.</td></tr>
              ) : filteredInventory.map(item => {
                const daysLeft = getDaysLeft(item.expiry_date);
                
                let colorCls = 'bg-emerald-100 text-emerald-700';
                let icon = <CheckCircle className="w-3.5 h-3.5" />;
                if (daysLeft <= 3) {
                  colorCls = 'bg-red-100 text-red-700 font-black';
                  icon = <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />;
                } else if (daysLeft <= 7) {
                  colorCls = 'bg-amber-100 text-amber-700';
                  icon = <Clock className="w-3.5 h-3.5" />;
                }

                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{item.name}</div>
                      <div className="text-xs text-slate-500 font-mono">{item.batch_code}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200 text-xs font-bold">
                        {item.warehouse}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800">
                      {item.qty} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatMoney(item.qty * item.cost)}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700">
                      {formatDate(item.expiry_date)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs ${colorCls}`}>
                        {icon} {daysLeft < 0 ? 'Đã hỏng' : `${daysLeft} ngày`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button 
                        onClick={() => navigate('/waste')}
                        className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg text-xs font-bold transition flex items-center gap-1 ml-auto border border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5"/> Xả hàng / Hủy
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
````

## File: src/features/inventory/ExportManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRightLeft, Plus, Search, Eye, X, Save,
  RefreshCw, AlertCircle, Package, Truck, Trash2, Box
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const EXPORT_TYPES = {
  INTERNAL_B1: { label: 'Xuất nội bộ B1', color: 'bg-blue-100 text-blue-700' },
  TRANSFER_T1: { label: 'Chuyển Siêu thị T1', color: 'bg-amber-100 text-amber-700' },
  TRANSFER_T4: { label: 'Chuyển Siêu thị T4', color: 'bg-purple-100 text-purple-700' },
  WASTE: { label: 'Hủy hàng / Hao hụt', color: 'bg-red-100 text-red-700' },
};

const MOCK_INVENTORY = [
  { id: '1', name: 'Thịt nạc vai', unit: 'kg', stock: 50 },
  { id: '2', name: 'Rau cải ngọt', unit: 'kg', stock: 20 },
  { id: '3', name: 'Nước ngọt Coca', unit: 'lon', stock: 150 },
  { id: '4', name: 'Gạo tẻ', unit: 'kg', stock: 200 },
];

export default function ExportManager() {
  const [exports, setExports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewExport, setViewExport] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    export_code: '',
    export_date: new Date().toISOString().split('T')[0],
    export_type: 'INTERNAL_B1',
    notes: '',
    items: [{ item_name: '', quantity: '', unit: 'kg' }]
  });

  // Fetch Data
  const fetchExports = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('stock_exports')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setExports(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExports(); }, []);

  // Filtered
  const filteredExports = useMemo(() => {
    return exports.filter(e => 
      e.export_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [exports, searchTerm]);

  // Form Actions
  const handleAddItem = () => {
    setForm({ ...form, items: [...form.items, { item_name: '', quantity: '', unit: 'kg' }] });
  };

  const handleRemoveItem = (index) => {
    const newItems = form.items.filter((_, i) => i !== index);
    setForm({ ...form, items: newItems });
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    
    // Nếu chọn tên nguyên liệu, tự động điền đơn vị
    if (field === 'item_name') {
      const invItem = MOCK_INVENTORY.find(i => i.name === value);
      if (invItem) newItems[index].unit = invItem.unit;
    }
    
    setForm({ ...form, items: newItems });
  };

  const handleSave = async () => {
    if (!form.export_code) return alert('Vui lòng nhập Mã phiếu xuất!');
    if (form.items.some(i => !i.item_name || !i.quantity || Number(i.quantity) <= 0)) {
      return alert('Vui lòng nhập đầy đủ thông tin các mặt hàng!');
    }

    setSaving(true);
    try {
      // 1. Lưu Header
      const { data: exportData, error: exportError } = await supabase
        .from('stock_exports')
        .insert([{
          export_code: form.export_code,
          export_date: form.export_date,
          export_type: form.export_type,
          notes: form.notes,
          status: 'COMPLETED'
        }])
        .select()
        .single();

      if (exportError) throw exportError;

      // 2. Lưu Details
      const detailsPayload = form.items.map(item => ({
        export_id: exportData.export_id,
        item_name: item.item_name,
        quantity: Number(item.quantity),
        unit: item.unit
      }));

      const { error: detailsError } = await supabase
        .from('stock_export_details')
        .insert(detailsPayload);

      if (detailsError) throw detailsError;

      alert('Tạo phiếu xuất kho thành công!');
      setShowModal(false);
      setForm({
        export_code: '', export_date: new Date().toISOString().split('T')[0],
        export_type: 'INTERNAL_B1', notes: '', items: [{ item_name: '', quantity: '', unit: 'kg' }]
      });
      fetchExports();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ArrowRightLeft className="w-7 h-7 text-blue-600" /> Xuất Kho & Điều chuyển
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý phiếu xuất nội bộ B1, chuyển hàng T1/T4 và hủy hàng</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchExports} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo Phiếu Xuất
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm mã phiếu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã Phiếu</th>
                <th className="px-4 py-3 font-semibold">Ngày Xuất</th>
                <th className="px-4 py-3 font-semibold">Loại Xuất</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredExports.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Chưa có phiếu xuất kho nào.</td></tr>
              ) : filteredExports.map(ex => {
                const type = EXPORT_TYPES[ex.export_type] || EXPORT_TYPES.INTERNAL_B1;
                return (
                  <tr key={ex.export_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{ex.export_code}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(ex.export_date)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${type.color}`}>{type.label}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{ex.notes || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                        Hoàn thành
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setViewExport(ex)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                        <Eye className="w-3.5 h-3.5"/> Chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU XUẤT */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ArrowRightLeft className="w-5 h-5 text-blue-400"/> Tạo Phiếu Xuất Kho</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-5">
              {/* Thông tin chung */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã phiếu xuất <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    placeholder="VD: PX-231102-01"
                    value={form.export_code}
                    onChange={e => setForm({...form, export_code: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày xuất</label>
                  <input 
                    type="date" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    value={form.export_date}
                    onChange={e => setForm({...form, export_date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Loại xuất</label>
                  <select 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.export_type}
                    onChange={e => setForm({...form, export_type: e.target.value})}
                  >
                    {Object.entries(EXPORT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <input 
                  type="text" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  placeholder="VD: Xuất nguyên liệu cho ca trưa..."
                  value={form.notes}
                  onChange={e => setForm({...form, notes: e.target.value})}
                />
              </div>

              {/* Danh sách mặt hàng */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách hàng xuất</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100">
                    <Plus className="w-3.5 h-3.5"/> Thêm dòng
                  </button>
                </div>

                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex-1">
                        <select 
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={item.item_name}
                          onChange={e => handleItemChange(idx, 'item_name', e.target.value)}
                        >
                          <option value="">-- Chọn mặt hàng --</option>
                          {MOCK_INVENTORY.map(inv => (
                            <option key={inv.id} value={inv.name}>{inv.name} (Tồn: {inv.stock} {inv.unit})</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-24">
                        <input 
                          type="number" 
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Số lượng"
                          value={item.quantity}
                          onChange={e => handleItemChange(idx, 'quantity', e.target.value)}
                        />
                      </div>
                      <div className="w-16 pt-2">
                        <span className="text-sm font-bold text-slate-600">{item.unit}</span>
                      </div>
                      <button 
                        onClick={() => handleRemoveItem(idx)}
                        disabled={form.items.length === 1}
                        className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4"/>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận Xuất kho
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT */}
      {viewExport && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> Chi tiết: {viewExport.export_code}</h3>
              <button onClick={() => setViewExport(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Ngày xuất:</span> <span className="font-bold">{formatDate(viewExport.export_date)}</span></div>
                <div><span className="text-slate-500">Loại:</span> <span className="font-bold">{EXPORT_TYPES[viewExport.export_type]?.label}</span></div>
                <div className="col-span-2"><span className="text-slate-500">Ghi chú:</span> <span className="font-medium">{viewExport.notes || '-'}</span></div>
              </div>

              <h4 className="font-bold text-slate-800 text-sm mb-2">Danh sách mặt hàng:</h4>
              <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Mặt hàng</th>
                    <th className="px-3 py-2 text-right font-semibold">Số lượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-3 py-2 text-slate-500 italic" colSpan="2">Đang tải chi tiết...</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button onClick={() => setViewExport(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/inventory/InventoryProcurementSuite.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import { Box, Truck, ShieldCheck, AlertTriangle, Search, Plus, CheckCircle, FileText, Scale, TrendingUp, X, PackageX, RefreshCw, MapPin, ClipboardList, Calculator } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};
const getDaysLeft = (expiryStr) => Math.ceil((new Date(expiryStr) - new Date()) / (1000 * 60 * 60 * 24));

export default function InventoryProcurementSuite() {
  const [activeTab, setActiveTab] = useState('PROCUREMENT');
  const [loading, setLoading] = useState(true);
  
  const [pos, setPos] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showInspectModal, setShowInspectModal] = useState(null);
  const [isCreatePOOpen, setIsCreatePOOpen] = useState(false);
  const [newPO, setNewPO] = useState({ supplier_id: '', id: '' });

  const fetchData = async () => {
    setLoading(true);
    const [resPos, resInv, resSup] = await Promise.all([
      supabase.from('purchase_orders').select('*'),
      supabase.from('inventory_batches').select('*'),
      supabase.from('suppliers').select('*')
    ]);
    if (!resPos.error) setPos(resPos.data);
    if (!resInv.error) setInventory(resInv.data);
    if (!resSup.error) setSuppliers(resSup.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  // Tạo PO mới
  const handleCreatePO = async () => {
    if (!newPO.supplier_id || !newPO.id) return alert('Nhập mã PO và chọn NCC');
    await supabase.from('purchase_orders').insert([{ id: newPO.id, supplier_id: newPO.supplier_id, status: 'PENDING_RECEIPT', total_amount: 0 }]);
    setIsCreatePOOpen(false);
    fetchData();
  };

  // Cập nhật trạng thái PO (Kiểm định xong -> COMPLETED)
  const handleInspect = async () => {
    await supabase.from('purchase_orders').update({ status: 'COMPLETED' }).eq('id', showInspectModal.id);
    setShowInspectModal(null);
    fetchData();
  };

  const kpis = useMemo(() => {
    const pendingValue = pos.filter(p => p.status === 'PENDING_RECEIPT').length; // Số lượng PO chờ
    const totalInvValue = inventory.reduce((sum, item) => sum + (item.qty * item.cost), 0);
    const danger = inventory.filter(i => getDaysLeft(i.expiry_date) <= 3).length;
    return { pendingValue, totalInvValue, danger };
  }, [pos, inventory]);

  // Render functions... (Tương tự các tab cũ nhưng map data từ state)
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* KPI Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">PO chờ kiểm định</span>
           <div className="text-2xl font-bold text-slate-800">{kpis.pendingValue} <span className="text-sm font-normal">đơn</span></div>
        </div>
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">Giá trị tồn kho</span>
           <div className="text-xl font-bold text-blue-600">{formatMoney(kpis.totalInvValue)}</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm">
           <span className="text-xs font-bold text-red-600 uppercase">Hàng cận Date</span>
           <div className="text-2xl font-bold text-red-700">{kpis.danger} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-300 mb-6 space-x-1">
        {['PROCUREMENT', 'INSPECTION', 'INVENTORY'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-3 text-sm font-bold border-b-2 transition ${activeTab === t ? 'border-blue-600 text-blue-600 bg-blue-50' : 'text-slate-500 hover:bg-slate-100'}`}>
            {t === 'PROCUREMENT' ? 'Thu mua & Báo giá' : t === 'INSPECTION' ? 'Kiểm định Cổng B1' : 'Tồn kho & Cận Date'}
          </button>
        ))}
      </div>

      {/* TAB 1 & 2: PO List */}
      {activeTab !== 'INVENTORY' && (
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <div className="flex justify-between mb-4">
            <h3 className="font-bold text-lg text-slate-800">Danh sách Đơn hàng (PO)</h3>
            <button onClick={() => setIsCreatePOOpen(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold flex gap-1"><Plus className="w-4 h-4"/> Tạo PO</button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b"><tr><th className="p-3">Mã PO</th><th className="p-3">NCC</th><th className="p-3 text-center">Trạng thái</th><th className="p-3 text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y">
              {pos.map(p => {
                const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800">{p.id}</td>
                    <td className="p-3 text-slate-600">{sup?.supplier_name || 'Không xác định'}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${p.status === 'PENDING_RECEIPT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{p.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      {p.status === 'PENDING_RECEIPT' && activeTab === 'INSPECTION' && (
                        <button onClick={() => setShowInspectModal(p)} className="px-3 py-1 bg-emerald-100 text-emerald-700 font-bold rounded text-xs flex gap-1 ml-auto"><Scale className="w-3 h-3"/> Cân & Kiểm định</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: INVENTORY (Tồn kho) */}
      {activeTab === 'INVENTORY' && (
        <div className="bg-white rounded-xl border shadow-sm p-4 overflow-x-auto">
           <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b"><tr><th className="p-3">Mặt hàng</th><th className="p-3">Kho</th><th className="p-3 text-right">Tồn</th><th className="p-3">Hạn sử dụng</th></tr></thead>
            <tbody className="divide-y">
              {inventory.map(i => {
                 const daysLeft = getDaysLeft(i.expiry_date);
                 return (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="p-3"><div className="font-bold">{i.name}</div><div className="text-xs font-mono">{i.batch_code}</div></td>
                    <td className="p-3"><span className="px-2 py-1 bg-slate-100 rounded text-xs font-bold">{i.warehouse}</span></td>
                    <td className="p-3 text-right font-bold">{i.qty} {i.unit}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded border text-xs font-bold ${daysLeft <= 3 ? 'bg-red-50 text-red-600' : daysLeft <= 7 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {formatDate(i.expiry_date)} ({daysLeft} ngày)
                      </span>
                    </td>
                  </tr>
                 )
              })}
            </tbody>
           </table>
        </div>
      )}

      {/* MODALS */}
      {showInspectModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="font-bold mb-4 text-lg">Kiểm định: {showInspectModal.id}</h3>
            <input type="number" placeholder="Cân thực tế (kg)" className="w-full border p-2 rounded mb-3" />
            <textarea placeholder="Lỗi hỏng, héo úa..." className="w-full border p-2 rounded mb-4" rows="2"></textarea>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowInspectModal(null)} className="px-4 py-2 border rounded font-bold">Hủy</button>
              <button onClick={handleInspect} className="px-4 py-2 bg-emerald-600 text-white rounded font-bold">Nhập Kho</button>
            </div>
          </div>
        </div>
      )}

      {isCreatePOOpen && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="font-bold mb-4 text-lg">Tạo Đơn PO Mới</h3>
            <input type="text" placeholder="Mã PO (VD: PO-231105)" value={newPO.id} onChange={e => setNewPO({...newPO, id: e.target.value})} className="w-full border p-2 rounded mb-3" />
            <select value={newPO.supplier_id} onChange={e => setNewPO({...newPO, supplier_id: e.target.value})} className="w-full border p-2 rounded mb-4">
              <option value="">-- Chọn NCC --</option>
              {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsCreatePOOpen(false)} className="px-4 py-2 border rounded font-bold">Hủy</button>
              <button onClick={handleCreatePO} className="px-4 py-2 bg-blue-600 text-white rounded font-bold">Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/inventory/StaffManager.jsx
````javascript
import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Search, Edit2, Trash2, X, Save, ShieldCheck, Phone, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const ROLES = {
  ADMIN: { label: 'Quản trị viên', color: 'bg-rose-100 text-rose-700' },
  CASHIER: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  CHEF: { label: 'Đầu bếp', color: 'bg-amber-100 text-amber-700' },
  WAREHOUSE: { label: 'Thủ kho', color: 'bg-emerald-100 text-emerald-700' },
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function StaffManager() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ full_name: '', role_code: 'CASHIER', phone: '', status: 'ACTIVE' });

  const fetchStaff = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (!error) setStaff(data);
    setLoading(false);
  };

  useEffect(() => { fetchStaff(); }, []);

  const filteredStaff = staff.filter(s => s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.phone?.includes(searchTerm));

  const handleSave = async () => {
    if (!form.full_name) return alert('Nhập tên nhân viên!');
    if (editingId) {
      await supabase.from('users').update(form).eq('user_id', editingId);
    } else {
      await supabase.from('users').insert([form]);
    }
    setShowModal(false);
    fetchStaff();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Xóa nhân sự này?')) {
      await supabase.from('users').delete().eq('user_id', id);
      fetchStaff();
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await supabase.from('users').update({ status: newStatus }).eq('user_id', user.user_id);
    setStaff(prev => prev.map(s => s.user_id === user.user_id ? { ...s, status: newStatus } : s));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Users className="w-7 h-7 text-blue-600" /> Quản lý Nhân sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Phân quyền truy cập hệ thống HNM KitchenOS</p>
        </div>
        <button onClick={() => { setForm({ full_name: '', role_code: 'CASHIER', phone: '', status: 'ACTIVE' }); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><UserPlus className="w-4 h-4" /> Thêm Nhân sự</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên hoặc SĐT..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-slate-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Họ và Tên</th>
              <th className="px-4 py-3 font-semibold">Vai trò</th>
              <th className="px-4 py-3 font-semibold">Số điện thoại</th>
              <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan="5" className="p-8 text-center text-slate-500">Đang tải...</td></tr> : 
             filteredStaff.map(user => (
              <tr key={user.user_id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-bold text-slate-800">{user.full_name}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${ROLES[user.role_code]?.color || 'bg-slate-100'}`}>
                    <ShieldCheck className="w-3.5 h-3.5" /> {ROLES[user.role_code]?.label || user.role_code}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600"><div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400"/> {user.phone || 'Chưa cập nhật'}</div></td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => toggleStatus(user)} className={`text-xs px-2.5 py-1 rounded-full font-bold transition ${user.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {user.status === 'ACTIVE' ? '● Hoạt động' : '○ Đã khóa'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setForm(user); setEditingId(user.user_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                  <button onClick={() => handleDelete(user.user_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
              <h3 className="font-bold flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Nhân sự' : 'Thêm Nhân sự'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên</label>
                <input type="text" className={INPUT_CLS} value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Vai trò / Phân quyền</label>
                <select className={INPUT_CLS} value={form.role_code} onChange={e => setForm({...form, role_code: e.target.value})}>
                  {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                <input type="text" className={INPUT_CLS} value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="VD: 0905.123.456" />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/inventory/StocktakeManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck, Plus, Search, Eye, X, Save,
  RefreshCw, AlertTriangle, Calculator, Printer, CheckCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

// Giả lập tồn kho hệ thống (Vì chưa có bảng inventory real-time)
const MOCK_SYSTEM_STOCK = {
  thit_nac: 50, thit_ba_chi: 30, bo: 20, ga: 40, tom: 15, ca: 60, 
  dau_phu: 80, trung: 200, rau: 100, gao: 500, canh: 80, gia_vi: 50,
  cafe_hat: 10, sua_dac: 24, tra_tui_loc: 5, dao_ngam: 15, cam_tuoi: 30, duong: 40, da_vien: 100
};

export default function StocktakeManager() {
  const { ingredientPrices } = useERP();

  const [stocktakes, setStocktakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewStocktake, setViewStocktake] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State (Dùng để nhập liệu)
  const [form, setForm] = useState({
    stocktake_code: '',
    stocktake_date: new Date().toISOString().split('T')[0],
    notes: '',
    items: [] // { key, system_qty, actual_qty, unit, variance }
  });

  const fetchStocktakes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('stocktakes')
        .select('*')
        .order('stocktake_date', { ascending: false });
      if (error) throw error;
      setStocktakes(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStocktakes(); }, []);

  const filteredStocktakes = useMemo(() => {
    return stocktakes.filter(s => 
      s.stocktake_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [stocktakes, searchTerm]);

  // ==========================================
  // XỬ LÝ TẠO PHIẾU MỚI
  // ==========================================
  const openNewStocktake = () => {
    // Khởi tạo danh sách các mặt hàng cần kiểm kê từ kho
    const initialItems = Object.entries(MOCK_SYSTEM_STOCK).map(([key, sysQty]) => {
      const ing = ingredientPrices[key];
      return {
        key,
        name: ing?.name || key,
        system_qty: sysQty,
        actual_qty: '', // Để trống cho thủ kho nhập
        unit: ing?.unit === 'kg' ? 'kg' : ing?.unit === 'lon' ? 'lon' : 'quả/ml',
        price: ing?.price || 0
      };
    });

    setForm({
      stocktake_code: `KK-${new Date().getTime().toString().slice(-6)}`,
      stocktake_date: new Date().toISOString().split('T')[0],
      notes: '',
      items: initialItems
    });
    setShowModal(true);
  };

  const handleActualQtyChange = (index, val) => {
    const newItems = [...form.items];
    newItems[index].actual_qty = val;
    setForm({ ...form, items: newItems });
  };

  // Tính toán chênh lệch & Thiệt hại
  const calculatedResult = useMemo(() => {
    let totalLossValue = 0;
    let missingCount = 0;
    let excessCount = 0;

    const processedItems = form.items.map(item => {
      const actual = item.actual_qty === '' ? item.system_qty : Number(item.actual_qty);
      const variance = actual - item.system_qty; // Âm = thiếu, Dương = thừa
      
      let factor = 1;
      if (item.unit === 'kg') factor = 1; 
      
      // Tính giá trị thiệt hại (Chỉ tính khi thiếu)
      if (variance < 0) {
        missingCount++;
        totalLossValue += Math.abs(variance) * item.price;
      } else if (variance > 0) {
        excessCount++;
      }

      return { ...item, actual_qty: actual, variance };
    });

    return { processedItems, totalLossValue, missingCount, excessCount };
  }, [form.items]);

  const handleSave = async () => {
    if (!form.stocktake_code) return alert('Vui lòng nhập Mã phiếu!');
    if (form.items.some(i => i.actual_qty === '')) {
      return alert('Vui lòng nhập số lượng thực tế cho tất cả các mặt hàng!');
    }

    setSaving(true);
    try {
      // 1. Lưu Header
      const { data: headerData, error: headerError } = await supabase
        .from('stocktakes')
        .insert([{
          stocktake_code: form.stocktake_code,
          stocktake_date: form.stocktake_date,
          notes: form.notes,
          status: 'COMPLETED'
        }])
        .select()
        .single();

      if (headerError) throw headerError;

      // 2. Lưu Details
      const detailsPayload = calculatedResult.processedItems.map(item => ({
        stocktake_id: headerData.stocktake_id,
        ingredient_key: item.key,
        system_qty: item.system_qty,
        actual_qty: Number(item.actual_qty),
        variance: item.variance,
        unit: item.unit
      }));

      const { error: detailError } = await supabase.from('stocktake_details').insert(detailsPayload);
      if (detailError) throw detailError;

      alert('Đã lưu biên bản kiểm kê!');
      setShowModal(false);
      fetchStocktakes();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardCheck className="w-7 h-7 text-blue-600" /> Kiểm Kê Kho
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Đối soát số lượng thực tế và xác định thất thoát</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchStocktakes} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={openNewStocktake} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo Phiếu Kiểm Kê
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm mã phiếu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã Phiếu</th>
                <th className="px-4 py-3 font-semibold">Ngày Kiểm Kê</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredStocktakes.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">Chưa có phiếu kiểm kê nào.</td></tr>
              ) : filteredStocktakes.map(st => (
                <tr key={st.stocktake_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-bold text-slate-800">{st.stocktake_code}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(st.stocktake_date)}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{st.notes || '-'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                      <CheckCircle className="w-3.5 h-3.5"/> Đã chốt
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setViewStocktake(st)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                      <Eye className="w-3.5 h-3.5"/> Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU KIỂM KÊ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ClipboardCheck className="w-5 h-5 text-blue-400"/> Lập Biên Bản Kiểm Kê</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã phiếu</label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-600" value={form.stocktake_code} onChange={e => setForm({...form, stocktake_code: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày kiểm kê</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.stocktake_date} onChange={e => setForm({...form, stocktake_date: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: Kiểm kê định kỳ..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden mt-4">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Mặt hàng</th>
                      <th className="px-3 py-2 text-right font-semibold">Tồn Hệ Thống</th>
                      <th className="px-3 py-2 text-center font-semibold bg-blue-50 text-blue-700">Thực Tế (Nhập)</th>
                      <th className="px-3 py-2 text-center font-semibold">Chênh Lệch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {calculatedResult.processedItems.map((item, idx) => (
                      <tr key={item.key} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{item.name}</td>
                        <td className="px-3 py-2 text-right text-slate-500">{formatNum(item.system_qty)} {item.unit}</td>
                        <td className="px-3 py-2 text-center bg-blue-50/30">
                          <input 
                            type="number" 
                            step="0.1"
                            className="w-24 px-2 py-1 border border-slate-300 rounded text-center font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                            value={item.actual_qty}
                            onChange={e => handleActualQtyChange(idx, e.target.value)}
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          {item.actual_qty !== '' && (
                            <span className={`font-bold ${item.variance < 0 ? 'text-rose-600' : item.variance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                              {item.variance > 0 ? '+' : ''}{formatNum(item.variance)} {item.unit}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="flex gap-4">
                <div className="text-sm">
                  <span className="text-slate-500">Thiếu hụt: </span>
                  <span className="font-bold text-rose-600">{calculatedResult.missingCount} mặt hàng</span>
                </div>
                <div className="text-sm">
                  <span className="text-slate-500">Thừa: </span>
                  <span className="font-bold text-amber-600">{calculatedResult.excessCount} mặt hàng</span>
                </div>
                <div className="text-sm border-l pl-4 border-slate-300">
                  <span className="text-slate-500">Tổng thiệt hại: </span>
                  <span className="font-black text-rose-600 text-lg">{formatMoney(calculatedResult.totalLossValue)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
                <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Chốt Kiểm Kê
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT */}
      {viewStocktake && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[80vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> Chi tiết: {viewStocktake.stocktake_code}</h3>
              <button onClick={() => setViewStocktake(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Ngày kiểm kê:</span> <span className="font-bold">{formatDate(viewStocktake.stocktake_date)}</span></div>
                <div><span className="text-slate-500">Ghi chú:</span> <span className="font-medium">{viewStocktake.notes || '-'}</span></div>
              </div>
              
              <h4 className="font-bold text-slate-800 text-sm mb-2">Danh sách mặt hàng chênh lệch:</h4>
              <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Mặt hàng</th>
                    <th className="px-3 py-2 text-right font-semibold">Tồn HT</th>
                    <th className="px-3 py-2 text-right font-semibold">Thực tế</th>
                    <th className="px-3 py-2 text-center font-semibold">Lệch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-3 py-2 text-slate-500 italic text-center" colSpan="4">Chi tiết sẽ được tải từ Database.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end shrink-0">
              <button onClick={() => setPrintModal(viewStocktake)} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 mr-2 flex items-center gap-2"><Printer className="w-4 h-4"/> In biên bản</button>
              <button onClick={() => setViewStocktake(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/menu-plan/MenuOptimizationModule.jsx
````javascript
import React, { useState, useMemo } from 'react';
import {
  Calculator, TrendingDown, AlertTriangle, CheckCircle,
  Sparkles, Info, X, ChefHat, Scale, Printer, Clock,
  PackageOpen, Truck, Users, Dices, RefreshCw
} from 'lucide-react';

// ==========================================
// 1. DỮ LIỆU MẪU & HELPERS
// ==========================================
const MAX_COST = 20000; // Ngân sách tối đa: 50% của 40.000đ

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatCalo = (val) => Math.round(val || 0) + ' kcal';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 });

const INGREDIENTS = {
  thit_nac: { name: 'Thịt nạc vai', raw: 50, yieldRate: 0.05, price: 105000, calo100: 175, unit: 'kg', packaging: 10 },
  thit_ba_chi: { name: 'Thịt ba chỉ', raw: 40, yieldRate: 0.1, price: 120000, calo100: 260, unit: 'kg', packaging: 10 },
  bo: { name: 'Thịt bò', raw: 40, yieldRate: 0.0, price: 260000, calo100: 118, unit: 'kg', packaging: 5 },
  ga: { name: 'Thịt gà', raw: 60, yieldRate: 0.2, price: 75000, calo100: 199, unit: 'kg', packaging: 10 },
  tom: { name: 'Tôm thẻ', raw: 40, yieldRate: 0.45, price: 170000, calo100: 82, unit: 'kg', packaging: 2 },
  ca: { name: 'Cá basa', raw: 70, yieldRate: 0.0, price: 60000, calo100: 124, unit: 'kg', packaging: 5 },
  dau_phu: { name: 'Đậu phụ', raw: 80, yieldRate: 0.0, price: 30000, calo100: 95, unit: 'kg', packaging: 5 },
  trung: { name: 'Trứng gà', raw: 50, yieldRate: 0.12, price: 55000, calo100: 166, unit: 'quả', packaging: 30 },
  rau: { name: 'Rau củ các loại', raw: 150, yieldRate: 0.2, price: 20000, calo100: 25, unit: 'kg', packaging: 5 },
  gao: { name: 'Gạo tẻ', raw: 115, yieldRate: 0.0, price: 17000, calo100: 344, unit: 'kg', packaging: 25 },
  canh: { name: 'Rau nấu canh', raw: 150, yieldRate: 0.2, price: 15000, calo100: 15, unit: 'kg', packaging: 5 },
  gia_vi: { name: 'Gia vị tổng hợp', raw: 10, yieldRate: 0.0, price: 40000, calo100: 0, unit: 'kg', packaging: 1 },
};

const MENU_CATALOG = {
  MAIN: {
    M01: { name: 'Thịt nạc vai luộc', type: 'CHEAP', ing: 'thit_nac' },
    M02: { name: 'Gà om nấm', type: 'CHEAP', ing: 'ga' },
    M03: { name: 'Thịt ba chỉ luộc', type: 'CHEAP', ing: 'thit_ba_chi' },
    M04: { name: 'Bò xào cần tỏi', type: 'EXPENSIVE', ing: 'bo' },
    M05: { name: 'Cá basa kho tiêu', type: 'CHEAP', ing: 'ca' },
    M06: { name: 'Tôm rang thịt', type: 'EXPENSIVE', ing: 'tom' },
  },
  SIDE: { P01: { name: 'Đậu phụ sốt cà chua', ing: 'dau_phu' }, P02: { name: 'Trứng gà ốp', ing: 'trung' } },
  VEG: { V01: { name: 'Rau muống luộc', ing: 'rau' }, V02: { name: 'Bắp cải luộc', ing: 'rau' }, V03: { name: 'Su su xào', ing: 'rau' } },
  SOUP: { S01: { name: 'Canh rau ngót', ing: 'canh' }, S02: { name: 'Canh bí xanh', ing: 'canh' } },
  RICE: { R01: { name: 'Cơm trắng', ing: 'gao' } }
};

const calcDishStats = (dishId) => {
  let dish = null;
  for (const cat in MENU_CATALOG) if (MENU_CATALOG[cat][dishId]) { dish = MENU_CATALOG[cat][dishId]; break; }
  if (!dish) return { cost: 0, calo: 0, rawWeight: 0, ingKey: null };
  const ing = INGREDIENTS[dish.ing];
  const actualRawWeight = ing.raw / (1 - ing.yieldRate);
  const cost = (actualRawWeight / 1000) * ing.price;
  const calo = (ing.raw / 100) * ing.calo100;
  return { cost, calo, rawWeight: actualRawWeight, ingKey: dish.ing };
};

const calcMealMatrix = (dishes) => {
  const mains = dishes.slice(0, 2).map(id => calcDishStats(id));
  const side = calcDishStats(dishes[2]);
  const veg = calcDishStats(dishes[3]);
  const soup = calcDishStats(dishes[4]);
  const rice = calcDishStats(dishes[5]);

  const fixedCost = side.cost + veg.cost + soup.cost + rice.cost;
  const fixedCalo = side.calo + veg.calo + soup.calo + rice.calo;
  const mainCosts = mains.map(m => m.cost).sort((a, b) => a - b);
  
  const avgCost = fixedCost + mains.reduce((s, m) => s + m.cost, 0); 
  const avgCalo = fixedCalo + mains.reduce((s, m) => s + m.calo, 0);
  const minCost = fixedCost + (mainCosts[0] || 0) + (mainCosts[1] || 0); 
  const maxCost = fixedCost + (mainCosts[mainCosts.length - 1] || 0) + (mainCosts[mainCosts.length - 2] || 0); 

  return { minCost, avgCost, maxCost, avgCalo, foodCostRatio: (avgCost / 40000) * 100 };
};

const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

const generateInitialData = () => {
  const menu = [];
  DAYS.forEach((day, idx) => {
    menu.push({
      id: `${day}-TRUA`, day, shift: 'Trưa',
      dishes: idx === 3 ? ['M04', 'M05', 'P02', 'V02', 'S01', 'R01'] : ['M03', 'M05', 'P01', 'V03', 'S02', 'R01']
    });
    menu.push({
      id: `${day}-CHIEU`, day, shift: 'Chiều',
      dishes: idx === 1 ? ['M01', 'M06', 'P02', 'V01', 'S02', 'R01'] : ['M02', 'M05', 'P02', 'V02', 'S01', 'R01']
    });
  });
  return menu;
};

export default function MenuOptimizationModule() {
  const [menuData, setMenuData] = useState(generateInitialData);
  const [detailModal, setDetailModal] = useState(null);
  const [showPrintMenuModal, setShowPrintMenuModal] = useState(false);
  
  const [toast, setToast] = useState(null);

  const [showSupplyModal, setShowSupplyModal] = useState(false);
  const [supplyParams, setSupplyParams] = useState({
    date: new Date().toISOString().split('T')[0],
    lunchQty: 1000,
    dinnerQty: 800
  });

  const [showRandomModal, setShowRandomModal] = useState(false);
  const [randomCombos, setRandomCombos] = useState([]);

  const kpis = useMemo(() => {
    let totalCost = 0, totalCalo = 0, overBudget = 0;
    menuData.forEach(m => {
      const stats = calcMealMatrix(m.dishes);
      totalCost += stats.avgCost; totalCalo += stats.avgCalo;
      if (stats.avgCost > MAX_COST) overBudget++;
    });
    return { avgCost: totalCost / menuData.length, avgCalo: totalCalo / menuData.length, overBudget, standard: menuData.length - overBudget };
  }, [menuData]);

  const runAIOptimization = () => {
    try {
      let replacedCount = 0; let costSaved = 0;
      const oldAvgCost = kpis.avgCost;

      const newMenu = menuData.map(meal => {
        const stats = calcMealMatrix(meal.dishes);
        let newDishes = [...meal.dishes];
        if (stats.avgCost > MAX_COST) {
          const expensiveIdx = newDishes.slice(0, 2).findIndex(id => MENU_CATALOG.MAIN[id]?.type === 'EXPENSIVE');
          if (expensiveIdx !== -1) {
            const cheapOptions = Object.keys(MENU_CATALOG.MAIN).filter(id => MENU_CATALOG.MAIN[id].type === 'CHEAP' && !newDishes.includes(id));
            if (cheapOptions.length > 0) {
              const oldDishCost = calcDishStats(newDishes[expensiveIdx]).cost;
              newDishes[expensiveIdx] = cheapOptions[0];
              const newDishCost = calcDishStats(cheapOptions[0]).cost;
              costSaved += (oldDishCost - newDishCost); replacedCount++;
            }
          }
        }
        return { ...meal, dishes: newDishes };
      });

      if (replacedCount > 0) {
        const newAvgCost = newMenu.reduce((s, m) => s + calcMealMatrix(m.dishes).avgCost, 0) / newMenu.length;
        setMenuData(newMenu); 
        setToast({ title: 'Tối ưu thành công!', msg: `Đã đổi ${replacedCount} món. Cost TB giảm từ ${formatMoney(oldAvgCost)} xuống ${formatMoney(newAvgCost)}.`, saved: costSaved });
        setTimeout(() => setToast(null), 5000);
      } else {
        alert('Toàn bộ thực đơn tuần này đã đạt chuẩn < 20.000đ/bữa. Không cần tối ưu!');
      }
    } catch (error) { alert("Lỗi AI: " + error.message); }
  };

  // ==========================================
  // THUẬT TOÁN RANDOM 28 COMBO ĐA DẠNG & CHUẨN COST
  // ==========================================
  const generateRandomCombos = () => {
    const allMains = Object.keys(MENU_CATALOG.MAIN); // Lấy cả món đắt và rẻ để random
    const allSides = Object.keys(MENU_CATALOG.SIDE);
    const allVegs = Object.keys(MENU_CATALOG.VEG);
    const allSoups = Object.keys(MENU_CATALOG.SOUP);

    const newCombos = DAYS.map(day => {
      const dayCombos = [];
      for (let i = 0; i < 4; i++) {
        // 1. Random chọn món
        const shuffledMains = [...allMains].sort(() => 0.5 - Math.random());
        let selectedMains = shuffledMains.slice(0, 2);
        let selectedSide = allSides[Math.floor(Math.random() * allSides.length)];
        let selectedVeg = allVegs[Math.floor(Math.random() * allVegs.length)];
        let selectedSoup = allSoups[Math.floor(Math.random() * allSoups.length)];

        let testDishes = [...selectedMains, selectedSide, selectedVeg, selectedSoup, 'R01'];
        let stats = calcMealMatrix(testDishes);

        // 2. Nếu vượt 20k, tự động đổi món đắt sang món rẻ
        if (stats.avgCost > MAX_COST) {
          const expIdx = testDishes.slice(0, 2).findIndex(id => MENU_CATALOG.MAIN[id].type === 'EXPENSIVE');
          if (expIdx !== -1) {
            const cheapOpts = Object.keys(MENU_CATALOG.MAIN).filter(id => MENU_CATALOG.MAIN[id].type === 'CHEAP' && !testDishes.includes(id));
            if (cheapOpts.length > 0) {
              testDishes[expIdx] = cheapOpts[0];
              stats = calcMealMatrix(testDishes); // Tính lại cost
            }
          }
        }

        dayCombos.push({
          id: `${day}-COMBO-${i+1}`,
          shift: i < 2 ? 'Trưa' : 'Chiều',
          dishes: testDishes,
          stats
        });
      }
      return { day, combos: dayCombos };
    });

    setRandomCombos(newCombos);
    setShowRandomModal(true);
  };

  const applyRandomCombo = (day, shift, newDishes) => {
    setMenuData(prev => prev.map(meal => {
      if (meal.day === day && meal.shift === shift) {
        return { ...meal, dishes: newDishes };
      }
      return meal;
    }));
    setToast({ title: 'Đã áp dụng Combo!', msg: `Thực đơn ${shift} ngày ${day} đã được cập nhật.`, saved: 0 });
    setTimeout(() => setToast(null), 3000);
  };

  const calculateSupplyPlan = () => {
    const dayMenu = menuData.filter(m => m.day === 'Thứ 2'); 
    const lunchMenu = dayMenu.find(m => m.shift === 'Trưa');
    const dinnerMenu = dayMenu.find(m => m.shift === 'Chiều');
    const materials = {};
    const addMaterial = (dishId, qtyFactor) => {
      if (!dishId) return;
      const stats = calcDishStats(dishId);
      if (!stats.ingKey) return;
      if (!materials[stats.ingKey]) materials[stats.ingKey] = 0;
      materials[stats.ingKey] += (stats.rawWeight * qtyFactor); 
    };
    const processMeal = (meal, totalQty) => {
      if (!meal) return;
      const mainQty = (totalQty * 2) / 4; 
      addMaterial(meal.dishes[0], mainQty); addMaterial(meal.dishes[1], mainQty);
      const sideQty = (totalQty * 1) / 2; addMaterial(meal.dishes[2], sideQty);
      const vegQty = (totalQty * 1) / 3; addMaterial(meal.dishes[3], vegQty);
      addMaterial(meal.dishes[4], totalQty); addMaterial(meal.dishes[5], totalQty);
      materials['gia_vi'] = (materials['gia_vi'] || 0) + (totalQty * 10); 
    };
    processMeal(lunchMenu, supplyParams.lunchQty);
    processMeal(dinnerMenu, supplyParams.dinnerQty);
    return Object.entries(materials).map(([key, totalRawWeightGram]) => {
      const ing = INGREDIENTS[key];
      const weightInKg = totalRawWeightGram / 1000; 
      const packagesNeeded = Math.ceil(weightInKg / ing.packaging);
      return { name: ing.name, totalWeight: weightInKg, unit: ing.unit, packaging: ing.packaging, packagesNeeded, estimatedCost: weightInKg * ing.price };
    }).sort((a, b) => b.totalWeight - a.totalWeight);
  };

  const supplyPlanData = useMemo(() => showSupplyModal ? calculateSupplyPlan() : [], [showSupplyModal, supplyParams, menuData]);
  const totalSupplyCost = supplyPlanData.reduce((sum, item) => sum + item.estimatedCost, 0);

  const timelineSteps = [
    { time: '07:00 - 08:00', title: 'Nhập nguyên liệu tại Cổng B1', desc: 'Thủ kho & Bếp trưởng cân, kiểm định chất lượng, nhập kho.', icon: Truck },
    { time: '08:00 - 09:30', title: 'Sơ chế & Pha lóc', desc: 'Phụ bếp sơ chế thịt, rau củ. Nấu nước dùng, hầm xương.', icon: ChefHat },
    { time: '09:30 - 10:15', title: 'Nấu nướng & Đóng gói', desc: 'Hoàn thiện các món ăn, chia suất, dán tem nhãn nhiệt.', icon: PackageOpen },
    { time: '10:15 - 10:30', title: 'Vận chuyển lên Tầng 2', desc: 'Bê xe đẩy hàng lên quầy POS Tầng 2 để chuẩn bị mở bán.', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans relative overflow-hidden">
      
      {/* CSS IN ẤN: Sửa lỗi ngắt trang & bảng dài */}
      <style>{`
        @media print {
          body { -webkit-print-color-adjust: exact; background-color: white; }
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            height: auto !important; 
            overflow: visible !important;
            padding: 0;
            margin: 0;
          }
          .no-print { display: none !important; }
          
          /* Kỹ thuật ngắt trang khi in bảng dài */
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in { animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* TOAST THÔNG BÁO */}
      {toast && (
        <div className="fixed top-6 right-6 z-[200] bg-emerald-600 text-white px-5 py-4 rounded-xl shadow-2xl flex items-start gap-4 animate-slide-in max-w-sm no-print">
          <div className="bg-white/20 p-2 rounded-full shrink-0"><Sparkles className="w-6 h-6 text-yellow-300" /></div>
          <div className="flex-1">
            <h4 className="font-bold text-lg">{toast.title}</h4>
            <p className="text-emerald-50 text-sm mt-1 leading-snug">{toast.msg}</p>
            {toast.saved > 0 && <div className="mt-2 bg-emerald-700/50 px-2 py-1 rounded inline-block text-xs font-bold">Tiết kiệm: {formatMoney(toast.saved)} / bữa</div>}
          </div>
          <button onClick={() => setToast(null)} className="text-emerald-200 hover:text-white transition"><X className="w-5 h-5"/></button>
        </div>
      )}

      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-7 h-7 text-blue-600" /> Menu Cost Control AI
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Tự động tối ưu Food Cost dưới 50% (Max 20.000đ/suất)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={generateRandomCombos} className="px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-purple-700 transition flex items-center gap-2">
            <Dices className="w-4 h-4" /> Gợi ý 28 Combo
          </button>
          <button onClick={() => setShowSupplyModal(true)} className="px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-emerald-700 transition flex items-center gap-2">
            <PackageOpen className="w-4 h-4" /> Kế hoạch Nhập kho
          </button>
          <button onClick={() => setShowPrintMenuModal(true)} className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition flex items-center gap-2">
            <Printer className="w-4 h-4" /> In Thực đơn
          </button>
          <button onClick={runAIOptimization} className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:scale-[1.02] transition-all flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-300" /> AI Tối ưu
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 no-print">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Ngân sách mục tiêu</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">20.000 đ</div>
        </div>
        <div className={`rounded-xl border p-4 shadow-sm ${kpis.avgCost > MAX_COST ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className={`text-xs font-bold uppercase ${kpis.avgCost > MAX_COST ? 'text-red-600' : 'text-emerald-600'}`}>Cost TB Thực tế</div>
          <div className={`text-2xl font-bold mt-1 ${kpis.avgCost > MAX_COST ? 'text-red-700' : 'text-emerald-700'}`}>{formatMoney(kpis.avgCost)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Calo TB / Bữa</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{formatCalo(kpis.avgCalo)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-center">
           <div className="text-xs font-bold text-slate-500 uppercase mb-2">Trạng thái Tuần</div>
           <div className="flex gap-2 text-sm font-bold">
             <span className="text-emerald-600 bg-emerald-100 px-3 py-1 rounded-lg flex items-center gap-1"><CheckCircle className="w-4 h-4"/> {kpis.standard} Đạt</span>
             <span className="text-red-600 bg-red-100 px-3 py-1 rounded-lg flex items-center gap-1"><AlertTriangle className="w-4 h-4"/> {kpis.overBudget} Vượt</span>
           </div>
        </div>
      </div>

      {/* BẢNG MA TRẬN TUẦN */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold w-24">Ngày</th>
                <th className="px-4 py-3 font-semibold w-20">Bữa</th>
                <th className="px-4 py-3 font-semibold min-w-[280px]">Bộ món</th>
                <th className="px-4 py-3 font-semibold text-right">Calo (TB)</th>
                <th className="px-4 py-3 font-semibold text-right">Cost TB</th>
                <th className="px-4 py-3 font-semibold text-center">Tỷ lệ Cost</th>
                <th className="px-4 py-3 font-semibold text-center">Đánh giá</th>
                <th className="px-4 py-3 font-semibold text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {menuData.map((meal) => {
                const stats = calcMealMatrix(meal.dishes);
                const isOver = stats.avgCost > MAX_COST;
                const isNear = stats.avgCost > MAX_COST * 0.9 && !isOver;
                
                return (
                  <tr key={meal.id} className={`transition-all duration-500 ${isOver ? 'bg-red-50/40 hover:bg-red-50/80' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-3 font-bold text-slate-800">{meal.day}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${meal.shift === 'Trưa' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>{meal.shift}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[350px]">
                        {meal.dishes.map((id, idx) => {
                          const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                          if (!dish) return null;
                          const isMain = !!MENU_CATALOG.MAIN[id];
                          return (
                            <span key={idx} className={`px-2 py-0.5 rounded text-[11px] border transition-colors duration-500 ${isMain ? 'font-black text-red-600 bg-red-50 border-red-300 shadow-sm' : 'font-semibold text-slate-700 bg-slate-100 border-slate-200'}`}>
                              {dish.name}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-600">{formatCalo(stats.avgCalo)}</td>
                    <td className={`px-4 py-3 text-right font-bold ${isOver ? 'text-red-600' : 'text-slate-800'}`}>{formatMoney(stats.avgCost)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center gap-2 justify-center">
                        <div className="w-full bg-slate-200 rounded-full h-2 max-w-[60px] overflow-hidden">
                          <div className={`h-2 rounded-full transition-all duration-500 ${isOver ? 'bg-red-500' : isNear ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(stats.foodCostRatio, 100)}%` }}></div>
                        </div>
                        <span className={`text-xs font-bold w-10 ${isOver ? 'text-red-600' : 'text-slate-600'}`}>{stats.foodCostRatio.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isOver ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-md"><AlertTriangle className="w-3.5 h-3.5" /> Vượt</span> 
                       : isNear ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md"><Info className="w-3.5 h-3.5" /> Sát ngưỡng</span> 
                       : <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md"><CheckCircle className="w-3.5 h-3.5" /> Đạt</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setDetailModal(meal)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold transition">Xem định lượng</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==========================================
          MODAL: 28 COMBO GỢI Ý (ĐÃ ĐƯA NÚT ĐẢO LÊN TRÊN)
      ========================================== */}
      {showRandomModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl overflow-hidden my-8 animate-fadeIn print-area relative">
            
            {/* Thanh Header Modal (Chứa nút Đảo Combo) */}
            <div className="bg-purple-700 px-6 py-4 flex flex-col md:flex-row justify-between items-center text-white print:bg-white print:text-black print:border-b-2 print:border-black gap-4">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2"><Dices className="w-6 h-6 text-yellow-300 print:text-black"/> Gợi ý 28 Combo Đa dạng</h2>
                <p className="text-sm text-purple-200 mt-1 print:text-slate-600">4 Combo/ngày (2 Trưa + 2 Chiều) • Tất cả đều đạt Cost &lt; 20.000đ (50%)</p>
              </div>
              
              <div className="flex gap-2 no-print">
                <button onClick={generateRandomCombos} className="px-4 py-2 bg-white text-purple-700 font-bold rounded-lg hover:bg-purple-50 transition flex items-center gap-2 shadow-sm">
                  <RefreshCw className="w-4 h-4"/> Đảo lại Combo khác
                </button>
                <button onClick={() => window.print()} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg shadow-md hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4" /> In Gợi ý</button>
                <button onClick={() => setShowRandomModal(false)} className="px-3 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600"><X className="w-5 h-5"/></button>
              </div>
            </div>

            <div className="p-6">
              <table className="w-full border-collapse border border-slate-300 text-sm print:border-black">
                <thead className="bg-slate-100 print:bg-gray-100">
                  <tr>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black w-24">Ngày</th>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black w-28">Bữa</th>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black">Bộ món (2 Mặn + 1 Phụ + 1 Rau + Canh + Cơm)</th>
                    <th className="border border-slate-300 px-3 py-2 text-right print:border-black w-24">Cost</th>
                    <th className="border border-slate-300 px-3 py-2 text-center print:border-black w-20 no-print">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {randomCombos.map((dayData) => (
                    <React.Fragment key={dayData.day}>
                      {dayData.combos.map((combo, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          {idx === 0 && (
                            <td rowSpan={4} className="border border-slate-300 px-3 py-2 font-bold text-center print:border-black align-middle">
                              {dayData.day}
                            </td>
                          )}
                          <td className="border border-slate-300 px-3 py-2 print:border-black font-semibold">
                            {combo.shift} (Gợi ý {idx % 2 + 1})
                          </td>
                          <td className="border border-slate-300 px-3 py-2 print:border-black">
                            <div className="flex flex-wrap gap-1">
                              {combo.dishes.map(id => {
                                const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                                if (!dish) return null;
                                const isMain = !!MENU_CATALOG.MAIN[id];
                                return (
                                  <span key={id} className={`px-1.5 py-0.5 rounded text-[11px] ${isMain ? 'font-bold text-red-600 print:text-black' : 'text-slate-600'}`}>
                                    {dish.name}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-right font-bold text-emerald-600 print:text-black print:border-black">
                            {formatMoney(combo.stats.avgCost)}
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-center print:border-black no-print">
                            <button 
                              onClick={() => { applyRandomCombo(dayData.day, combo.shift, combo.dishes); setShowRandomModal(false); }}
                              className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold hover:bg-blue-200 transition"
                            >
                              Áp dụng
                            </button>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KẾ HOẠCH CUNG ỨNG */}
      {showSupplyModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden my-8 animate-fadeIn print-area relative">
            <div className="no-print absolute top-4 right-4 flex gap-2 z-10">
              <button onClick={() => window.print()} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg shadow-md hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4" /> In Phiếu</button>
              <button onClick={() => setShowSupplyModal(false)} className="px-4 py-2 bg-red-100 text-red-700 font-bold rounded-lg hover:bg-red-200"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-6 md:p-8 space-y-6">
              <div className="text-center mb-6 border-b border-slate-300 pb-4">
                <h2 className="text-2xl font-black uppercase text-slate-800">Phiếu Yêu Cầu Nhập Nguyên Liệu</h2>
                <p className="font-semibold text-slate-600">Bếp ăn Bệnh viện Bạch Mai Cơ sở 2 (HNM)</p>
                <p className="text-sm italic text-slate-500">Ngày sản xuất: {new Date(supplyParams.date).toLocaleDateString('vi-VN')}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-6 items-end no-print">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày sản xuất</label>
                  <input type="date" className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.date} onChange={e => setSupplyParams({...supplyParams, date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Số suất Bữa Trưa</label>
                  <input type="number" className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-amber-600 outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.lunchQty} onChange={e => setSupplyParams({...supplyParams, lunchQty: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Số suất Bữa Chiều</label>
                  <input type="number" className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-indigo-600 outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.dinnerQty} onChange={e => setSupplyParams({...supplyParams, dinnerQty: Number(e.target.value)})} />
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col print:border-black">
                  <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center print:bg-white">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2"><Scale className="w-5 h-5 text-blue-600"/> Định lượng thô cần nhập</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap border-collapse print:border-2 print:border-black">
                      <thead className="bg-slate-100 border-b text-slate-600 print:bg-gray-100">
                        <tr>
                          <th className="px-4 py-3 font-semibold border print:border-black">Nguyên liệu</th>
                          <th className="px-4 py-3 font-semibold text-right border print:border-black">Tổng KL</th>
                          <th className="px-4 py-3 font-semibold text-center border print:border-black">Quy cách</th>
                          <th className="px-4 py-3 font-semibold text-right border print:border-black">SL Nhập</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-black">
                        {supplyPlanData.map((item, idx) => (
                          <tr key={idx} className="hover:bg-blue-50/50 transition">
                            <td className="px-4 py-3 font-bold text-slate-800 border print:border-black">{item.name}</td>
                            <td className="px-4 py-3 text-right font-bold text-blue-600 border print:border-black">{formatNum(item.totalWeight)} {item.unit}</td>
                            <td className="px-4 py-3 text-center text-slate-500 text-xs border print:border-black">Thùng {item.packaging}kg</td>
                            <td className="px-4 py-3 text-right border print:border-black">
                              <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded font-black print:bg-transparent print:border-none">{item.packagesNeeded} thùng</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 print:bg-white">
                        <tr>
                          <td colSpan="3" className="px-4 py-3 font-bold text-right border print:border-black text-slate-700">Tổng chi phí dự kiến:</td>
                          <td className="px-4 py-3 text-right font-black text-emerald-600 border print:border-black text-lg">{formatMoney(totalSupplyCost)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 print:border-black">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-6"><Clock className="w-5 h-5 text-indigo-600"/> Tiến độ Sản xuất (B1)</h3>
                  <div className="relative border-l-2 border-indigo-200 ml-3 space-y-6 pb-4 print:border-black">
                    {timelineSteps.map((step, idx) => {
                      const Icon = step.icon;
                      return (
                        <div key={idx} className="relative pl-6">
                          <div className="absolute -left-[17px] top-1 bg-white p-1 rounded-full border-2 border-indigo-500 print:border-black">
                            <Icon className="w-4 h-4 text-indigo-600 print:text-black" />
                          </div>
                          <div className="text-xs font-black text-indigo-600 mb-0.5 print:text-black">{step.time}</div>
                          <div className="font-bold text-slate-800 text-sm">{step.title}</div>
                          <div className="text-xs text-slate-500 mt-1 leading-snug">{step.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="hidden print:flex justify-between px-10 mt-16">
                <div className="text-center"><p className="font-bold text-lg">Bếp trưởng lập phiếu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold text-lg">Thủ kho xác nhận</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL IN THỰC ĐƠN */}
      {showPrintMenuModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-none shadow-2xl w-full max-w-4xl min-h-[90vh] print-area relative animate-fadeIn text-black">
            <div className="no-print absolute top-4 right-4 flex gap-2">
              <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 flex items-center gap-2"><Printer className="w-4 h-4" /> In Ngay</button>
              <button onClick={() => setShowPrintMenuModal(false)} className="px-4 py-2 bg-slate-200 text-slate-800 font-bold rounded-lg hover:bg-slate-300">Đóng</button>
            </div>
            <div className="p-8 md:p-12">
              <div className="text-center mb-8 border-b-2 border-black pb-4">
                <h2 className="text-2xl font-black uppercase mb-1">Thực đơn Tuần - HNM KitchenOS</h2>
                <p className="font-semibold">Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)</p>
              </div>
              <table className="w-full border-collapse border-2 border-black text-sm mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black px-2 py-2 text-center font-bold">Ngày</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Bữa</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Món Mặn (2/4)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Món Phụ (1/2)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Rau (1/3)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Canh & Cơm</th>
                  </tr>
                </thead>
                <tbody>
                  {menuData.map((meal) => {
                    const mains = meal.dishes.slice(0, 2).map(id => MENU_CATALOG.MAIN[id]?.name);
                    const sides = [MENU_CATALOG.SIDE[meal.dishes[2]]?.name];
                    const vegs = [MENU_CATALOG.VEG[meal.dishes[3]]?.name];
                    const soups = [MENU_CATALOG.SOUP[meal.dishes[4]]?.name];
                    const rice = MENU_CATALOG.RICE[meal.dishes[5]]?.name;
                    return (
                      <tr key={meal.id}>
                        <td className="border border-black px-2 py-2 text-center font-bold">{meal.day}</td>
                        <td className="border border-black px-2 py-2 text-center font-bold">{meal.shift}</td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4 font-bold">{mains.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{sides.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{vegs.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{soups.map((m, i) => <li key={i}>{m}</li>)}{rice && <li>{rice}</li>}</ul></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex justify-between px-10 mt-12">
                <div className="text-center"><p className="font-bold text-lg">Người lập biểu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold text-lg">Bếp trưởng phê duyệt</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT ĐỊNH LƯỢNG */}
      {detailModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold flex items-center gap-2"><ChefHat className="w-5 h-5 text-blue-400"/> Định lượng: {detailModal.day} ({detailModal.shift})</h3>
              <button onClick={() => setDetailModal(null)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-3 gap-3 mb-2">
                 <div className="bg-slate-50 p-3 rounded-lg border text-center"><div className="text-xs text-slate-500 font-bold uppercase">Cost Thấp</div><div className="font-bold text-emerald-600 mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).minCost)}</div></div>
                 <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-center"><div className="text-xs text-blue-600 font-bold uppercase">Cost TB</div><div className="font-bold text-blue-700 text-lg mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).avgCost)}</div></div>
                 <div className="bg-rose-50 p-3 rounded-lg border border-rose-200 text-center"><div className="text-xs text-rose-600 font-bold uppercase">Cost Cao</div><div className="font-bold text-rose-700 mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).maxCost)}</div></div>
              </div>
              {detailModal.dishes.map((id, idx) => {
                const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                if (!dish) return null;
                const ing = INGREDIENTS[dish.ing]; const stats = calcDishStats(id);
                return (
                  <div key={idx} className="flex justify-between items-center p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                    <div className="flex-1"><div className="font-bold text-slate-800 flex items-center gap-2">{dish.name}{MENU_CATALOG.MAIN[id]?.type === 'EXPENSIVE' && <span className="bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded">Đắt</span>}</div><div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Scale className="w-3 h-3"/> {ing.name} • Định lượng: {ing.raw}g (Hao hụt {ing.yieldRate*100}%)</div></div>
                    <div className="text-right"><div className="text-sm font-bold text-amber-600">{formatCalo(stats.calo)}</div><div className="text-xs font-bold text-blue-600">{formatMoney(stats.cost)}</div></div>
                  </div>
                );
              })}
            </div>
            <div className="p-5 border-t bg-slate-50 shrink-0 flex justify-between items-center"><span className="font-bold text-slate-700">Tổng Calo TB:</span><div className="text-lg font-black text-amber-600">{formatCalo(calcMealMatrix(detailModal.dishes).avgCalo)}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/patients/PatientManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Plus, Search, Edit2, Trash2, X, Save,
  RefreshCw, AlertTriangle, MapPin, Stethoscope
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
const EMPTY_FORM = { patient_code: '', full_name: '', department: 'ICU', bed_number: '', doctor_name: '' };

export default function PatientManager() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPatients(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPatients(); }, []);

  const filteredPatients = useMemo(() => {
    return patients.filter(p => 
      p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.patient_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.bed_number.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [patients, searchTerm]);

  const handleSave = async () => {
    if (!form.patient_code || !form.full_name || !form.bed_number) {
      return alert('Vui lòng nhập Mã BN, Họ tên và Số giường!');
    }
    setSaving(true);
    try {
      if (editingId) {
        const { error } = await supabase.from('patients').update(form).eq('patient_id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('patients').insert([form]);
        if (error) throw error;
      }
      setShowModal(false);
      fetchPatients();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await supabase.from('patients').delete().eq('patient_id', deleteTarget.patient_id);
      setDeleteTarget(null);
      fetchPatients();
    } catch (err) {
      alert("Lỗi: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" /> Quản lý Bệnh nhân
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Danh mục bệnh nhân nội trú phục vụ y lệnh dinh dưỡng</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchPatients} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Bệnh nhân
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên, mã BN, giường..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã BN</th>
                <th className="px-4 py-3 font-semibold">Họ và Tên</th>
                <th className="px-4 py-3 font-semibold">Khoa / Phòng</th>
                <th className="px-4 py-3 font-semibold text-center">Số giường</th>
                <th className="px-4 py-3 font-semibold">Bác sĩ điều trị</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredPatients.map(p => (
                <tr key={p.patient_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{p.patient_code}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{p.full_name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 w-fit">
                      <MapPin className="w-3 h-3"/> {p.department}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-rose-600">{p.bed_number}</td>
                  <td className="px-4 py-3 text-slate-600 flex items-center gap-1 mt-1"><Stethoscope className="w-3.5 h-3.5"/> {p.doctor_name || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setForm(p); setEditingId(p.patient_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={() => setDeleteTarget(p)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Bệnh nhân' : 'Thêm Bệnh nhân'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã Bệnh nhân <span className="text-red-500">*</span></label>
                  <input type="text" className={INPUT_CLS} value={form.patient_code} onChange={e => setForm({...form, patient_code: e.target.value})} placeholder="VD: BN001" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên <span className="text-red-500">*</span></label>
                  <input type="text" className={INPUT_CLS} value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Khoa / Phòng</label>
                  <select className={INPUT_CLS} value={form.department} onChange={e => setForm({...form, department: e.target.value})}>
                    <option>ICU</option><option>Tim Mạch</option><option>Nội Thận</option><option>Tiêu Hóa</option><option>Ngoại Khoa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số giường <span className="text-red-500">*</span></label>
                  <input type="text" className={INPUT_CLS} value={form.bed_number} onChange={e => setForm({...form, bed_number: e.target.value})} placeholder="VD: G.12" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Bác sĩ điều trị</label>
                <input type="text" className={INPUT_CLS} value={form.doctor_name} onChange={e => setForm({...form, doctor_name: e.target.value})} placeholder="VD: BS. Trần Minh" />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Xóa bệnh nhân?</h3>
            <p className="text-sm text-slate-600 mb-6">Bạn có chắc muốn xóa <strong>{deleteTarget.full_name}</strong> khỏi danh mục?</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/payroll/PayrollManager.tsx
````typescript
import { useState, useEffect } from 'react';
import { 
  Wallet, ShieldCheck, Utensils, Search, FileSpreadsheet, 
  Lock, Eye, X, Calculator, TrendingUp 
} from 'lucide-react';

// ==========================================
// HÀM TIỆN ÍCH
// ==========================================
const formatVND = (amount: number) => {
  if (!amount || amount === 0) return <span className="text-slate-400">—</span>;
  return <span>{Math.round(amount).toLocaleString('vi-VN')} đ</span>;
};

const getRoleBadge = (role: string) => {
  switch (role) {
    case 'KITCHEN_MANAGER': return <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Quản lý chung</span>;
    case 'HEAD_CHEF': return <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Bếp trưởng</span>;
    case 'CHEF': return <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Đầu bếp chính</span>;
    case 'SERVER_CASHIER': return <span className="bg-teal-100 text-teal-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Thu ngân & PV</span>;
    case 'CLEANER_WASHER': return <span className="bg-slate-200 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Tạp vụ & Rửa</span>;
    default: return <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-[11px] font-bold">{role}</span>;
  }
};

// ==========================================
// MOCK DATA (Sẽ thay bằng API gọi Supabase sau)
// ==========================================
const initialMockData = [
  { id: '1', name: 'Nguyễn Văn A', role: 'KITCHEN_MANAGER', baseSalary: 15000000, insuranceSalary: 6000000, workdays: 26, earlyShifts: 4, otHours: 0, advance: 0, isInsuranceEnabled: true },
  { id: '2', name: 'Trần Thị B', role: 'HEAD_CHEF', baseSalary: 12000000, insuranceSalary: 5000000, workdays: 24, earlyShifts: 10, otHours: 5, advance: 1000000, isInsuranceEnabled: true },
  { id: '3', name: 'Lê Văn C', role: 'CHEF', baseSalary: 8000000, insuranceSalary: 4500000, workdays: 26, earlyShifts: 0, otHours: 10, advance: 0, isInsuranceEnabled: true },
  { id: '4', name: 'Phạm Thị D', role: 'SERVER_CASHIER', baseSalary: 6000000, insuranceSalary: 4500000, workdays: 2, earlyShifts: 1, otHours: 0, advance: 0, isInsuranceEnabled: false }, // Nhân viên mới, 2 công, tắt BH
  { id: '5', name: 'Hoàng Văn E', role: 'CLEANER_WASHER', baseSalary: 5000000, insuranceSalary: 4500000, workdays: 0, earlyShifts: 0, otHours: 0, advance: 0, isInsuranceEnabled: true },
];

export default function PayrollManager() {
  const [payrollData, setPayrollData] = useState<any[]>(initialMockData);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<any>(null);

  // Hàm tính toán toàn bộ dữ liệu
  const processedData = payrollData.map(emp => {
    // 1. Lương theo công (Chia 26 ngày công chuẩn)
    const luongTheoCong = Math.round((emp.baseSalary / 26) * emp.workdays);
    
    // 2. Phụ cấp (Cơm 30k/công + Sáng 15k/ca sớm + Tăng ca 50k/giờ)
    const tienAnCa = emp.workdays * 30000;
    const tienAnSang = emp.earlyShifts * 15000;
    const tienTangCa = emp.otHours * 50000;
    const tienPhuCap = tienAnCa + tienAnSang + tienTangCa;
    
    // 3. Trích BHXH (Chỉ trừ khi làm >= 14 công VÀ Kế toán bật checkbox)
    const trichBHXH = (emp.workdays >= 14 && emp.isInsuranceEnabled) ? Math.round(emp.insuranceSalary * 0.105) : 0;
    const congTyDongBH = (emp.workdays >= 14 && emp.isInsuranceEnabled) ? Math.round(emp.insuranceSalary * 0.215) : 0;
    
    // 4. Thực lĩnh
    const thucLinh = luongTheoCong + tienPhuCap - trichBHXH - emp.advance;

    return {
      ...emp,
      luongTheoCong,
      tienAnCa,
      tienAnSang,
      tienTangCa,
      tienPhuCap,
      trichBHXH,
      congTyDongBH,
      thucLinh
    };
  });

  // Tính toán KPIs
  const totalFund = processedData.reduce((sum, item) => sum + item.thucLinh, 0);
  const totalInsuranceEmp = processedData.reduce((sum, item) => sum + item.trichBHXH, 0);
  const totalInsuranceComp = processedData.reduce((sum, item) => sum + item.congTyDongBH, 0);
  const totalMeal = processedData.reduce((sum, item) => sum + item.tienPhuCap, 0);

  // Cập nhật State khi Kế toán sửa trực tiếp trên bảng
  const handleUpdate = (id: string, field: string, value: any) => {
    setPayrollData(prev => prev.map(emp => emp.id === id ? { ...emp, [field]: value } : emp));
  };

  const filteredData = processedData.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Xuất Excel (CSV)
  const handleExportExcel = () => {
    const headers = ['Nhân viên', 'Chức vụ', 'Lương CB', 'Công', 'Ca sớm', 'Tăng ca', 'Lương công', 'Phụ cấp', 'BHXH trừ', 'Tạm ứng', 'Thực lĩnh'];
    const rows = filteredData.map(r => [
      r.name, r.role, r.baseSalary, r.workdays, r.earlyShifts, r.otHours, r.luongTheoCong, r.tienPhuCap, r.trichBHXH, r.advance, r.thucLinh
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BangLuong_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bảng công & Tính lương</h1>
          <p className="text-sm text-slate-500">Quản lý lương, bảo hiểm và phúc lợi nhân sự</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button onClick={handleExportExcel} className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <FileSpreadsheet size={18} /> Xuất Excel
          </button>
          <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <Lock size={18} /> Chốt bảng lương
          </button>
        </div>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><Wallet size={16} className="text-emerald-500"/> Tổng quỹ lương thực lĩnh</p>
          <p className="text-2xl font-black text-slate-800">{formatVND(totalFund)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><ShieldCheck size={16} className="text-blue-500"/> BHXH NV đóng (10.5%)</p>
          <p className="text-2xl font-black text-blue-600">{formatVND(totalInsuranceEmp)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><TrendingUp size={16} className="text-purple-500"/> BHXH C.ty đóng (21.5%)</p>
          <p className="text-2xl font-black text-purple-600">{formatVND(totalInsuranceComp)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><Utensils size={16} className="text-orange-500"/> Phúc lợi ăn uống</p>
          <p className="text-2xl font-black text-orange-600">{formatVND(totalMeal)}</p>
        </div>
      </div>

      {/* BẢNG LƯƠNG */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" placeholder="Tìm nhân viên..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3">Nhân viên</th>
                <th className="p-3 text-center">Công</th>
                <th className="p-3 text-center">Sáng sớm</th>
                <th className="p-3 text-right">Lương CB</th>
                <th className="p-3 text-right">Lương công</th>
                <th className="p-3 text-right text-orange-600">Phụ cấp</th>
                <th className="p-3 text-center">Đóng BH</th>
                <th className="p-3 text-right text-blue-600">Trừ BHXH</th>
                <th className="p-3 text-right text-purple-600">Tạm ứng</th>
                <th className="p-3 text-right text-slate-800">Thực lĩnh</th>
                <th className="p-3 text-center"></th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-3">
                    <div className="font-bold text-slate-800 text-sm mb-0.5">{row.name}</div>
                    <div>{getRoleBadge(row.role)}</div>
                  </td>
                  <td className="p-3 text-center">
                    <input type="number" value={row.workdays} onChange={(e) => handleUpdate(row.id, 'workdays', Number(e.target.value))} className="w-14 text-center border rounded p-1 font-bold text-sm focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-center">
                    <input type="number" value={row.earlyShifts} onChange={(e) => handleUpdate(row.id, 'earlyShifts', Number(e.target.value))} className="w-14 text-center border rounded p-1 text-sm focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-right text-slate-500 text-xs">{formatVND(row.baseSalary)}</td>
                  <td className="p-3 text-right font-semibold">{formatVND(row.luongTheoCong)}</td>
                  <td className="p-3 text-right text-orange-600 text-xs font-semibold">{formatVND(row.tienPhuCap)}</td>
                  <td className="p-3 text-center">
                    <input type="checkbox" checked={row.isInsuranceEnabled} onChange={(e) => handleUpdate(row.id, 'isInsuranceEnabled', e.target.checked)} className="w-4 h-4 accent-emerald-600 cursor-pointer" title="Bật/tắt đóng BHXH tháng này" />
                  </td>
                  <td className="p-3 text-right text-red-500 text-xs font-semibold">{row.trichBHXH > 0 ? `-${Math.round(row.trichBHXH).toLocaleString()} đ` : '—'}</td>
                  <td className="p-3 text-right">
                    <input type="number" value={row.advance} onChange={(e) => handleUpdate(row.id, 'advance', Number(e.target.value))} className="w-20 text-right border rounded p-1 text-xs text-purple-600 focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-right font-black text-blue-700 bg-blue-50/30">{formatVND(row.thucLinh)}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => { setSelectedEmp(row); setIsModalOpen(true); }} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition" title="Xem phiếu lương">
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PHIẾU LƯƠNG (PAYSLIP) */}
      {isModalOpen && selectedEmp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Phiếu Lương</h2>
                <p className="text-slate-300 text-sm mt-1">Kỳ lương: Tháng {selectedMonth.split('-')[1]}/{selectedMonth.split('-')[0]}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600 p-1.5 rounded-lg transition"><X size={20}/></button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6 pb-4 border-b border-dashed">
                <p className="font-bold text-lg">{selectedEmp.name}</p>
                <div className="mt-1">{getRoleBadge(selectedEmp.role)}</div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương cơ bản:</span>
                  <span className="font-semibold">{formatVND(selectedEmp.baseSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương theo công ({selectedEmp.workdays}/26):</span>
                  <span className="font-semibold">{formatVND(selectedEmp.luongTheoCong)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp ăn ca ({selectedEmp.workdays} công):</span>
                  <span className="font-semibold text-emerald-600">+{formatVND(selectedEmp.tienAnCa)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp ăn sáng ({selectedEmp.earlyShifts} ca):</span>
                  <span className="font-semibold text-emerald-600">+{formatVND(selectedEmp.tienAnSang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trích nộp BHXH (10.5%):</span>
                  <span className="font-semibold text-red-500">-{formatVND(selectedEmp.trichBHXH)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tạm ứng:</span>
                  <span className="font-semibold text-purple-600">-{formatVND(selectedEmp.advance)}</span>
                </div>
                
                <div className="pt-4 mt-2 border-t-2 border-slate-200 flex justify-between items-center">
                  <span className="font-bold text-slate-800 uppercase">Thực lĩnh:</span>
                  <span className="font-black text-xl text-blue-700">{formatVND(selectedEmp.thucLinh)}</span>
                </div>
              </div>
            </div>
            
            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition">Đóng</button>
              <button className="px-4 py-2 text-sm font-bold text-white bg-slate-800 rounded-lg hover:bg-slate-900 transition">In phiếu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/po/PurchaseOrderManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText, Plus, Search, Eye, X, Save,
  RefreshCw, Trash2, Truck, CheckCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const STATUS = {
  DRAFT: { label: 'Nháp', color: 'bg-slate-100 text-slate-700' },
  SENT: { label: 'Đã gửi NCC', color: 'bg-blue-100 text-blue-700' },
  RECEIVED: { label: 'Đã nhận hàng', color: 'bg-emerald-100 text-emerald-700' },
  CANCELLED: { label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
};

export default function PurchaseOrderManager() {
  const { ingredientPrices } = useERP();
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form
  const [form, setForm] = useState({
    po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0],
    expected_date: '', notes: '', items: [{ ingredient_key: '', quantity: '', unit: '', unit_price: '' }]
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resOrders, resSup] = await Promise.all([
        supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('suppliers').select('*')
      ]);
      if (resOrders.error) throw resOrders.error;
      if (resSup.error) throw resSup.error;
      setOrders(resOrders.data || []);
      setSuppliers(resSup.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => o.po_code.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [orders, searchTerm]);

  // Xử lý Form
  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_key: '', quantity: '', unit: '', unit_price: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    
    // Tự động điền đơn vị và giá hiện tại khi chọn nguyên liệu
    if (field === 'ingredient_key') {
      const ing = ingredientPrices[value];
      if (ing) {
        newItems[index].unit = ing.unit;
        newItems[index].unit_price = ing.price.toString();
      }
    }
    setForm({ ...form, items: newItems });
  };

  // Tính tổng tiền Form
  const formTotal = useMemo(() => {
    return form.items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_price)), 0);
  }, [form.items]);

  const handleSave = async () => {
    if (!form.po_code || !form.supplier_id) return alert('Vui lòng nhập mã PO và chọn NCC!');
    if (form.items.some(i => !i.ingredient_key || !i.quantity)) return alert('Vui lòng nhập đủ thông tin mặt hàng!');

    setSaving(true);
    try {
      // 1. Lưu Header
      const { data: header, error: headerError } = await supabase
        .from('purchase_orders')
        .insert([{
          po_code: form.po_code,
          supplier_id: form.supplier_id,
          order_date: form.order_date,
          expected_date: form.expected_date || null,
          notes: form.notes,
          total_amount: formTotal,
          status: 'SENT'
        }])
        .select()
        .single();
      
      if (headerError) throw headerError;

      // 2. Lưu Details
      const details = form.items.map(item => ({
        po_id: header.po_id,
        ingredient_key: item.ingredient_key,
        quantity: Number(item.quantity),
        unit: item.unit,
        unit_price: Number(item.unit_price),
        total_price: Number(item.quantity) * Number(item.unit_price)
      }));

      const { error: detailError } = await supabase.from('purchase_order_details').insert(details);
      if (detailError) throw detailError;

      alert('Tạo Đơn mua hàng thành công!');
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-7 h-7 text-blue-600" /> Đơn Mua Hàng (PO)
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Lên đơn đặt hàng trước khi NCC giao tới</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo Đơn PO
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm mã PO..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã PO</th>
                <th className="px-4 py-3 font-semibold">Nhà cung cấp</th>
                <th className="px-4 py-3 font-semibold">Ngày đặt</th>
                <th className="px-4 py-3 font-semibold text-right">Tổng tiền</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map(o => {
                const sup = suppliers.find(s => s.supplier_id === o.supplier_id);
                const st = STATUS[o.status] || STATUS.DRAFT;
                return (
                  <tr key={o.po_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{o.po_code}</td>
                    <td className="px-4 py-3 text-slate-600">{sup?.supplier_name || 'N/A'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(o.order_date)}</td>
                    <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(o.total_amount)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${st.color}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setViewOrder(o)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                        <Eye className="w-3.5 h-3.5"/> Xem
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PO */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400"/> Tạo Đơn Mua Hàng</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã PO <span className="text-red-500">*</span></label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-blue-600" value={form.po_code} onChange={e => setForm({...form, po_code: e.target.value})} placeholder="VD: PO-231102-01" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhà cung cấp <span className="text-red-500">*</span></label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}>
                    <option value="">-- Chọn NCC --</option>
                    {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày đặt</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.order_date} onChange={e => setForm({...form, order_date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày dự kiến giao</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.expected_date} onChange={e => setForm({...form, expected_date: e.target.value})} />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách mặt hàng đặt</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100">
                    <Plus className="w-3.5 h-3.5"/> Thêm dòng
                  </button>
                </div>
                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex-1">
                        <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={item.ingredient_key} onChange={e => handleItemChange(idx, 'ingredient_key', e.target.value)}>
                          <option value="">-- Chọn mặt hàng --</option>
                          {Object.entries(ingredientPrices).map(([key, ing]) => (
                            <option key={key} value={key}>{ing.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-24">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="SL" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} />
                      </div>
                      <div className="w-16 pt-2"><span className="text-sm font-bold text-slate-600">{item.unit}</span></div>
                      <div className="w-32">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="Đơn giá" value={item.unit_price} onChange={e => handleItemChange(idx, 'unit_price', e.target.value)} />
                      </div>
                      <div className="w-32 pt-2 text-right font-bold text-slate-700 text-sm">
                        {formatMoney(Number(item.quantity) * Number(item.unit_price))}
                      </div>
                      <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="text-lg font-black text-blue-600">Tổng tiền: {formatMoney(formTotal)}</div>
              <div className="flex gap-2">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
                <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Gửi Đơn PO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT (Rút gọn) */}
      {viewOrder && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> PO: {viewOrder.po_code}</h3>
              <button onClick={() => setViewOrder(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">NCC:</span> <span className="font-bold">{suppliers.find(s => s.supplier_id === viewOrder.supplier_id)?.supplier_name}</span></div>
                <div><span className="text-slate-500">Ngày đặt:</span> <span className="font-bold">{formatDate(viewOrder.order_date)}</span></div>
                <div className="col-span-2"><span className="text-slate-500">Tổng tiền:</span> <span className="font-bold text-blue-600">{formatMoney(viewOrder.total_amount)}</span></div>
              </div>
              <p className="text-center text-slate-500 italic text-sm mt-4">Chi tiết mặt hàng sẽ được hiển thị tại đây.</p>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button onClick={() => setViewOrder(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/pos/Floor2POSScreen.jsx
````javascript
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Utensils, Coffee, Soup, Search, ShoppingCart, Trash2, Plus, Minus,
  CreditCard, Banknote, QrCode, User, CheckCircle, X, Printer,
  LayoutGrid, RotateCcw, AlertCircle, Users, Contact, Check
} from 'lucide-react';

// ==========================================
// HELPERS & CONSTANTS
// ==========================================
const formatMoney = (val) => {
  if (!val) return '0 đ';
  return Math.round(val).toLocaleString('vi-VN') + ' đ';
};

const CATEGORIES = [
  { id: 'ALL', name: 'Tất cả món', icon: LayoutGrid },
  { id: 'COM', name: 'Cơm', icon: Utensils },
  { id: 'PHO', name: 'Phở', icon: Soup },
  { id: 'BUN', name: 'Bún Chả', icon: Utensils },
  { id: 'CHAO', name: 'Cháo', icon: Soup },
  { id: 'CAFE', name: 'Cafe & Nước Ép', icon: Coffee },
];

const CUSTOMER_TYPES = [
  { id: 'GUEST', label: 'Khách lẻ', icon: User },
  { id: 'DOCTOR', label: 'Y Bác sĩ', icon: Contact },
  { id: 'STAFF', label: 'Nhân viên', icon: Users },
];

// Mock Data với Modifiers (Tùy chọn)
const MOCK_MENU = [
  // Cơm
  { id: 'C01', cat: 'COM', name: 'Cơm sườn nướng', keywords: 'com suon cs', price: 45000, stock: 20, hasModifiers: false, icon: '🍛' },
  { id: 'C02', cat: 'COM', name: 'Cơm gà xối mỡ', keywords: 'com ga cg', price: 45000, stock: 15, hasModifiers: false, icon: '🍗' },
  { id: 'C03', cat: 'COM', name: 'Cơm cá kho tộ', keywords: 'com ca cc', price: 40000, stock: 0, hasModifiers: false, icon: '🐟' }, // Hết hàng
  
  // Phở (Có tuỳ chọn)
  { 
    id: 'P01', cat: 'PHO', name: 'Phở Bò', keywords: 'pho bo pb', price: 40000, stock: 50, hasModifiers: true, icon: '🍜',
    modifiers: [
      { group: 'Loại thịt', options: ['Tái', 'Chín', 'Nạm', 'Gầu'] },
      { group: 'Kích cỡ', options: ['Tiêu chuẩn', 'Lớn (+10k)'] }
    ]
  },
  { id: 'P02', cat: 'PHO', name: 'Phở Gà', keywords: 'pho ga pg', price: 35000, stock: 30, hasModifiers: false, icon: '🍲' },

  // Bún
  { id: 'B01', cat: 'BUN', name: 'Bún chả Hà Nội', keywords: 'bun cha bc', price: 35000, stock: 25, hasModifiers: false, icon: '🥢' },
  { id: 'B02', cat: 'BUN', name: 'Bún chả Nem cua', keywords: 'bun cha nem bcn', price: 45000, stock: 10, hasModifiers: false, icon: '🦀' },

  // Cháo
  { id: 'CH01', cat: 'CHAO', name: 'Cháo gà hạt sen', keywords: 'chao ga cg', price: 30000, stock: 12, hasModifiers: false, icon: '🥣' },
  { id: 'CH02', cat: 'CHAO', name: 'Cháo thịt bằm', keywords: 'chao thit ctb', price: 25000, stock: 20, hasModifiers: false, icon: '🍲' },

  // Cafe (Có tuỳ chọn)
  { 
    id: 'CF01', cat: 'CAFE', name: 'Cafe sữa đá', keywords: 'cafe sua cf', price: 25000, stock: 99, hasModifiers: true, icon: '🥤',
    modifiers: [
      { group: 'Đá / Đường', options: ['Bình thường', 'Ít đá', 'Không đường', 'Ít đường'] },
      { group: 'Kích cỡ', options: ['Vừa', 'Lớn (+5k)'] }
    ]
  },
  { id: 'CF02', cat: 'CAFE', name: 'Nước cam ép', keywords: 'nuoc cam nc', price: 30000, stock: 15, hasModifiers: false, icon: '🍊' },
];

export default function Floor2POSScreen() {
  const searchRef = useRef(null);

  // States
  const [activeCat, setActiveCat] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStock, setFilterStock] = useState(false); // Chỉ hiện món còn hàng
  const [cart, setCart] = useState([]);
  const [customerType, setCustomerType] = useState('GUEST');
  
  // Modifier Modal State
  const [modifierItem, setModifierItem] = useState(null);
  const [selectedModifiers, setSelectedModifiers] = useState({});

  // Payment Modal State
  const [showPayment, setShowPayment] = useState(false);
  const [payMethod, setPayMethod] = useState('CASH'); // CASH | QR | CARD
  const [cashReceived, setCashReceived] = useState('');

  // ==========================================
  // LOGIC TÌM KIẾM & LỌC
  // ==========================================
  const filteredMenu = useMemo(() => {
    return MOCK_MENU.filter(item => {
      const matchCat = activeCat === 'ALL' || item.cat === activeCat;
      const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || item.keywords.includes(searchTerm.toLowerCase());
      const matchStock = !filterStock || item.stock > 0;
      return matchCat && matchSearch && matchStock;
    });
  }, [activeCat, searchTerm, filterStock]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  // ==========================================
  // KEYBOARD SHORTCUTS (F2, F4, F9)
  // ==========================================
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0) { setPayMethod('CASH'); setShowPayment(true); }
      }
      if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) { handleProcessPayment(); }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]); // Dependency cart để F9 biết giỏ có hàng hay không

  // ==========================================
  // HANDLERS GIỎ HÀNG
  // ==========================================
  const handleItemClick = useCallback((item) => {
    if (item.stock <= 0) return; // Chặn nếu hết hàng
    
    if (item.hasModifiers) {
      setModifierItem(item);
      // Khởi tạo options mặc định
      const defaultMods = {};
      item.modifiers.forEach(m => defaultMods[m.group] = m.options[0]);
      setSelectedModifiers(defaultMods);
    } else {
      addToCart(item, {});
    }
  }, []);

  const addToCart = (item, mods) => {
    // Tạo ID duy nhất dựa trên món + tùy chọn (để gộp món giống nhau)
    const modString = Object.values(mods).join('_');
    const cartItemId = `${item.id}_${modString}`;
    
    // Tính giá tiền có cộng thêm phụ phí (nếu chọn size lớn)
    let extraPrice = 0;
    if (mods['Kích cỡ'] === 'Lớn (+10k)') extraPrice += 10000;
    if (mods['Kích cỡ'] === 'Lớn (+5k)') extraPrice += 5000;
    const finalPrice = item.price + extraPrice;

    setCart(prev => {
      const existing = prev.find(i => i.cartItemId === cartItemId);
      if (existing) {
        return prev.map(i => i.cartItemId === cartItemId ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...item, cartItemId, price: finalPrice, basePrice: item.price, qty: 1, mods }];
    });
  };

  const updateQty = (cartItemId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.cartItemId === cartItemId) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : item;
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const removeItem = (cartItemId) => setCart(prev => prev.filter(i => i.cartItemId !== cartItemId));
  const clearCart = () => { setCart([]); setShowPayment(false); };

  // ==========================================
  // HANDLERS THANH TOÁN
  // ==========================================
  const handleProcessPayment = () => {
    if (cart.length === 0) return;
    
    // Giả lập in bill & lưu DB
    console.log(`Đã thanh toán đơn ${cartTotal}đ bằng ${payMethod}`);
    
    // Reset ngay lập tức
    setShowPayment(false);
    clearCart();
    setCashReceived('');
  };

  // Render Modifiers Modal
  const handleConfirmModifiers = () => {
    addToCart(modifierItem, selectedModifiers);
    setModifierItem(null);
  };

  const changeAmount = Number(cashReceived) - cartTotal;

  // ==========================================
  // RENDER UI
  // ==========================================
  return (
    <div className="h-screen bg-slate-100 flex flex-col overflow-hidden font-sans select-none">
      
      {/* ===== HEADER ===== */}
      <header className="bg-white border-b border-slate-200 h-16 px-4 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3 w-1/3">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-md"><Utensils className="w-5 h-5" /></div>
          <div>
            <h1 className="font-bold text-lg text-slate-800 leading-tight">POS Tầng 2</h1>
            <p className="text-[11px] text-slate-500 font-bold">Thu ngân: <span className="text-blue-600">POS-T2-01</span></p>
          </div>
        </div>
        
        {/* Thanh Tìm kiếm (F2) */}
        <div className="relative w-1/3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            ref={searchRef}
            type="text" 
            placeholder="Tìm món (F2) - VD: 'bc', 'cf'..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-12 py-2 bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-xl text-sm font-semibold outline-none transition-all"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-white px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-400 border border-slate-200">F2</div>
        </div>

        {/* Trạng thái đơn */}
        <div className="w-1/3 flex justify-end items-center gap-4">
          <div className="bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase">Đơn hiện tại:</span>
            <span className="text-lg font-black text-slate-800">#{Math.floor(Math.random() * 900) + 100}</span>
          </div>
        </div>
      </header>

      {/* ===== MAIN BODY (65/35) ===== */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* === CỘT TRÁI (65%): MENU === */}
        <div className="flex-[2] flex flex-col min-w-0 bg-slate-50">
          
          {/* Categories */}
          <div className="p-3 bg-white border-b border-slate-200 shrink-0 overflow-x-auto no-scrollbar flex gap-2">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const isActive = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCat(cat.id)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-150 border-2 ${
                    isActive 
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-[1.02]' 
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Filter Bar */}
          <div className="px-4 py-2 bg-slate-50 flex justify-between items-center shrink-0">
            <span className="text-xs font-bold text-slate-500 uppercase">Danh sách món ({filteredMenu.length})</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={filterStock} 
                onChange={(e) => setFilterStock(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-xs font-bold text-slate-600">Chỉ hiện món còn hàng</span>
            </label>
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto p-4 pt-0">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredMenu.map(item => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  disabled={item.stock <= 0}
                  className={`bg-white p-3 rounded-2xl border-2 shadow-sm text-left flex flex-col justify-between h-32 relative overflow-hidden transition-all group ${
                    item.stock <= 0 
                      ? 'opacity-50 border-slate-200 cursor-not-allowed grayscale' 
                      : 'border-transparent hover:border-blue-400 hover:shadow-lg active:scale-95'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-3xl">{item.icon}</span>
                    {item.stock <= 0 ? (
                      <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded">Hết</span>
                    ) : item.stock < 10 ? (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded">Còn {item.stock}</span>
                    ) : null}
                  </div>
                  
                  <div>
                    <div className="font-bold text-slate-800 text-sm leading-tight line-clamp-2 mb-1 group-hover:text-blue-700">{item.name}</div>
                    <div className="flex justify-between items-center">
                      <span className="text-blue-600 font-black">{formatMoney(item.price)}</span>
                      {item.hasModifiers && <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">Tùy chọn</span>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* === CỘT PHẢI (35%): CART & CHECKOUT === */}
        <div className="flex-1 max-w-[420px] bg-white border-l border-slate-200 flex flex-col shadow-[-10px_0_20px_-10px_rgba(0,0,0,0.05)] z-10 shrink-0">
          
          {/* Cart Header & Customer Type */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-black text-slate-800 flex items-center gap-2 text-lg">
                <ShoppingCart className="w-5 h-5 text-blue-600" /> Giỏ hàng
                {totalItems > 0 && <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">{totalItems}</span>}
              </h2>
              {cart.length > 0 && (
                <button onClick={clearCart} className="text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 px-2 py-1 rounded flex items-center gap-1 transition">
                  <RotateCcw className="w-3 h-3" /> Xóa
                </button>
              )}
            </div>
            
            {/* Customer Toggle */}
            <div className="flex gap-1 bg-slate-200/60 p-1 rounded-xl">
              {CUSTOMER_TYPES.map(type => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.id}
                    onClick={() => setCustomerType(type.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      customerType === type.id ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/30">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <ShoppingCart className="w-16 h-16 mb-3 opacity-20" />
                <p className="text-sm font-bold">Giỏ hàng trống</p>
                <p className="text-xs">Chọn món để bắt đầu</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.cartItemId} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm animate-fadeIn">
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex-1 pr-2">
                      <span className="font-bold text-slate-800 text-sm leading-tight block">{item.name}</span>
                      {/* Hiển thị Modifiers */}
                      {Object.keys(item.mods).length > 0 && (
                        <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded inline-block mt-1">
                          {Object.values(item.mods).join(' • ')}
                        </span>
                      )}
                    </div>
                    <button onClick={() => removeItem(item.cartItemId)} className="text-slate-300 hover:text-red-500 transition p-1">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm font-black text-blue-600">{formatMoney(item.price)}</span>
                    <div className="flex items-center gap-1 bg-slate-100 rounded-lg border border-slate-200 p-1">
                      <button onClick={() => updateQty(item.cartItemId, -1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-slate-600 hover:text-blue-600 active:scale-90 transition">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-black text-sm">{item.qty}</span>
                      <button onClick={() => updateQty(item.cartItemId, 1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-slate-600 hover:text-blue-600 active:scale-90 transition">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout Panel */}
          <div className="p-4 border-t border-slate-200 bg-white shadow-[0_-5px_15px_-5px_rgba(0,0,0,0.05)]">
            <div className="flex justify-between items-center mb-4">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-xs">Tổng cộng</span>
              <span className="text-3xl font-black text-slate-800">{formatMoney(cartTotal)}</span>
            </div>

            {/* Quick Pay Methods */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <button onClick={() => { setPayMethod('CASH'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50">
                <Banknote className="w-5 h-5 mb-1 text-emerald-600" />
                <span className="text-xs font-bold">Tiền mặt</span>
                <span className="text-[9px] font-semibold text-slate-400">(F4)</span>
              </button>
              <button onClick={() => { setPayMethod('QR'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50">
                <QrCode className="w-5 h-5 mb-1 text-blue-600" />
                <span className="text-xs font-bold">Chuyển khoản</span>
              </button>
              <button onClick={() => { setPayMethod('CARD'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50">
                <CreditCard className="w-5 h-5 mb-1 text-purple-600" />
                <span className="text-xs font-bold">Thẻ NV</span>
              </button>
            </div>

            {/* Nút Thanh toán lớn */}
            <button
              onClick={() => { setPayMethod('CASH'); setShowPayment(true); }}
              disabled={cart.length === 0}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-lg shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:bg-slate-300 disabled:shadow-none transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Printer className="w-5 h-5" /> THANH TOÁN & IN BILL
              <span className="bg-blue-700 px-2 py-0.5 rounded text-xs ml-2">F9</span>
            </button>
          </div>
        </div>
      </main>

      {/* ==========================================
          MODAL: TÙY CHỌN MÓN (MODIFIERS)
      ========================================== */}
      {modifierItem && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">{modifierItem.name}</h3>
              <button onClick={() => setModifierItem(null)} className="hover:text-red-400 p-1 bg-slate-800 rounded-lg"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-5">
              {modifierItem.modifiers.map((modGroup, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{modGroup.group}</label>
                  <div className="flex flex-wrap gap-2">
                    {modGroup.options.map(opt => {
                      const isSelected = selectedModifiers[modGroup.group] === opt;
                      return (
                        <button
                          key={opt}
                          onClick={() => setSelectedModifiers(prev => ({ ...prev, [modGroup.group]: opt }))}
                          className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                            isSelected ? 'bg-blue-50 border-blue-600 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt} {isSelected && <Check className="w-4 h-4 inline ml-1" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <button onClick={handleConfirmModifiers} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-md transition">
                Xác nhận - {formatMoney(modifierItem.price)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: THANH TOÁN
      ========================================== */}
      {showPayment && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                {payMethod === 'CASH' ? <Banknote className="w-5 h-5 text-emerald-400"/> : payMethod === 'QR' ? <QrCode className="w-5 h-5 text-blue-400"/> : <CreditCard className="w-5 h-5 text-purple-400"/>}
                {payMethod === 'CASH' ? 'Thu Tiền Mặt' : payMethod === 'QR' ? 'Quét Mã QR' : 'Thẻ Nhân Viên'}
              </h3>
              <button onClick={() => setShowPayment(false)} className="hover:text-red-400 p-1 bg-slate-800 rounded-lg"><X className="w-5 h-5"/></button>
            </div>

            <div className="p-5">
              <div className="text-center mb-6">
                <div className="text-sm font-bold text-slate-500 uppercase mb-1">Cần thu</div>
                <div className="text-4xl font-black text-blue-700">{formatMoney(cartTotal)}</div>
              </div>

              {/* Tiền mặt */}
              {payMethod === 'CASH' && (
                <div className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Khách đưa</label>
                    <input
                      type="number"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-full text-right text-3xl font-black px-4 py-3 border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="0"
                      autoFocus
                    />
                  </div>
                  
                  {/* Gợi ý mệnh giá */}
                  <div className="grid grid-cols-4 gap-2">
                    {[50000, 100000, 200000, 500000].map(amount => (
                      <button key={amount} onClick={() => setCashReceived(amount.toString())} className="py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold text-slate-700 border border-slate-300 transition active:scale-95">
                        {amount / 1000}K
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setCashReceived(cartTotal.toString())} className="w-full py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-lg text-sm font-bold transition">
                    Khách đưa đủ tiền
                  </button>

                  {/* Tính thừa */}
                  {cashReceived !== '' && (
                    <div className={`p-3 rounded-xl flex justify-between items-center mt-2 ${changeAmount < 0 ? 'bg-red-50 text-red-700 border-2 border-red-200' : 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200'}`}>
                      <span className="font-bold text-sm uppercase">{changeAmount < 0 ? 'Còn thiếu' : 'Tiền thừa'}</span>
                      <span className="text-2xl font-black">{formatMoney(Math.abs(changeAmount))}</span>
                    </div>
                  )}
                </div>
              )}

              {/* QR */}
              {payMethod === 'QR' && (
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 animate-fadeIn">
                  <QrCode className="w-32 h-32 text-slate-800 mb-3" />
                  <p className="text-sm font-bold text-slate-700">Quét mã VietQR</p>
                  <p className="text-xs text-slate-500 mt-1">Vietcombank - HNM Kitchen</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2">
              <button onClick={() => setShowPayment(false)} className="px-6 py-3 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition">Hủy</button>
              <button 
                onClick={handleProcessPayment}
                disabled={payMethod === 'CASH' && Number(cashReceived) < cartTotal}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-5 h-5" /> HOÀN TẤT (F9)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
````

## File: src/features/pos/PosTerminal.tsx
````typescript
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Users, CreditCard, QrCode, Banknote, Utensils } from 'lucide-react';

type Shift = "BREAKFAST" | "LUNCH" | "DINNER" | "NIGHT";
type PaymentMethod = "MEAL_CARD_SCAN" | "QR_TRANSFER" | "CASH" | "VOUCHER";
type CustomerType = "GUEST" | "EMPLOYEE";

export default function PosTerminal({
  cashierId = "00000000-0000-0000-0000-000000000000",
  shift = "LUNCH"
}: {
  cashierId?: string;
  shift?: Shift;
}) {
  const [customerType, setCustomerType] = useState<CustomerType>("GUEST");
  const [payment, setPayment] = useState<PaymentMethod>("CASH");
  const [counters, setCounters] = useState({ guest: 0, employee: 0 });
  const [scanBuffer, setScanBuffer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState({ text: '', type: '' });
  
  const inputRef = useRef<HTMLInputElement>(null);
  const PRICE = 40000; // Mức giá duy nhất theo thực tế
  const COMBO_ID = "11111111-2222-3333-4444-555555555555"; // Giả sử đây là ID của Suất 40k trong DB

  // Tự động focus vào ô quét thẻ
  useEffect(() => {
    const refocus = setInterval(() => {
      if (document.activeElement !== inputRef.current) inputRef.current?.focus();
    }, 500);
    return () => clearInterval(refocus);
  }, []);

  const submitTransaction = useCallback(
    async (cardRef?: string) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      setToastMsg({ text: '', type: '' });

      // Nếu là Nhân viên, mặc định thanh toán bằng thẻ (để đối soát lương)
      const finalPayment = customerType === "EMPLOYEE" ? "MEAL_CARD_SCAN" : payment;
      const amount = customerType === "EMPLOYEE" ? 0 : PRICE; // Nhân viên tạm tính 0đ trên POS, trừ vào lương sau

      // Cập nhật bộ đếm Optimistic UI
      setCounters(prev => ({
        ...prev,
        [customerType === "GUEST" ? "guest" : "employee"]: prev[customerType === "GUEST" ? "guest" : "employee"] + 1
      }));

      const { error } = await supabase.from("sales_transactions").insert({
        combo_id: COMBO_ID,
        shift: shift,
        payment_method: finalPayment,
        quantity: 1,
        total_gross_amount: amount,
        cashier_id: cashierId,
        card_ref: cardRef || (customerType === "EMPLOYEE" ? "EMP_SCAN" : null),
        // Ghi chú để phân biệt khách và nhân viên
        note: customerType === "EMPLOYEE" ? "Suất ăn nhân viên (Định mức ca)" : "Khách lẻ"
      });

      if (error) {
        // Rollback nếu lỗi
        setCounters(prev => ({
          ...prev,
          [customerType === "GUEST" ? "guest" : "employee"]: prev[customerType === "GUEST" ? "guest" : "employee"] - 1
        }));
        setToastMsg({ text: `Lỗi: ${error.message}`, type: 'error' });
      } else {
        setToastMsg({ 
          text: `Đã phát 1 suất ${customerType === "EMPLOYEE" ? "cho Nhân viên" : "Khách"} thành công!`, 
          type: 'success' 
        });
        setTimeout(() => setToastMsg({ text: '', type: '' }), 3000);
      }
      setIsSubmitting(false);
    },
    [customerType, payment, shift, cashierId, isSubmitting]
  );

  const handleScanKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const cardRef = scanBuffer.trim();
      if (cardRef.length >= 4) {
        submitTransaction(cardRef);
        setScanBuffer("");
      }
      return;
    }
    setScanBuffer((prev) => prev + e.key);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 select-none flex flex-col justify-center items-center">
      
      <div className="w-full max-w-4xl">
        {/* HEADER */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-3">
              🍚 QUẦY PHÁT CƠM
            </h1>
            <p className="text-slate-400 mt-1">Ca trực: {shift} | Nhân viên: Admin</p>
          </div>
          <div className="flex gap-4">
            <div className="text-right">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Khách lẻ</div>
              <div className="text-3xl font-black text-blue-400">{counters.guest}</div>
            </div>
            <div className="w-px bg-slate-700"></div>
            <div className="text-right">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Nhân viên</div>
              <div className="text-3xl font-black text-emerald-400">{counters.employee}</div>
            </div>
          </div>
        </div>

        {/* CHỌN ĐỐI TƯỢNG (KHÁCH / NHÂN VIÊN) */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => { setCustomerType("GUEST"); setPayment("CASH"); }}
            className={`p-4 rounded-xl border-2 transition flex items-center justify-center gap-3 font-bold text-lg
              ${customerType === "GUEST" ? "bg-blue-600 border-blue-400" : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"}`}
          >
            <Users size={24} /> KHÁCH LẺ (Thu tiền)
          </button>
          <button
            onClick={() => { setCustomerType("EMPLOYEE"); setPayment("MEAL_CARD_SCAN"); }}
            className={`p-4 rounded-xl border-2 transition flex items-center justify-center gap-3 font-bold text-lg
              ${customerType === "EMPLOYEE" ? "bg-emerald-600 border-emerald-400" : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"}`}
          >
            <User size={24} /> NHÂN VIÊN (Định mức ca)
          </button>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* CỘT TRÁI: THÔNG TIN SUẤT ĂN */}
          <div className="col-span-1 space-y-4">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <div className="text-slate-400 text-xs mb-2 uppercase tracking-wider">Suất ăn tiêu chuẩn</div>
              <div className="text-xl font-bold mb-1">Cơm Bữa Chính</div>
              <div className="text-emerald-400 font-semibold text-lg">40.000 đ</div>
            </div>

            {customerType === "EMPLOYEE" ? (
              <div className="bg-emerald-900/40 border border-emerald-500/50 rounded-xl p-4 text-center">
                <p className="text-emerald-400 font-bold mb-1">1 Suất / 1 Ca</p>
                <p className="text-xs text-emerald-200/70">Sẽ tự động trừ vào bảng lương cuối tháng</p>
              </div>
            ) : (
              <div className="bg-slate-800 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-3 uppercase tracking-wider">Hình thức thanh toán</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "CASH", label: "Tiền mặt", icon: <Banknote size={16}/> },
                    { id: "QR_TRANSFER", label: "Chuyển khoản", icon: <QrCode size={16}/> }
                  ].map(p => (
                    <button
                      key={p.id}
                      onClick={() => setPayment(p.id as PaymentMethod)}
                      className={`py-3 rounded-lg text-sm font-bold transition flex flex-col items-center justify-center gap-1
                        ${payment === p.id ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-400 hover:bg-slate-600"}`}
                    >
                      {p.icon} {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: QUÉT THẺ VÀ NÚT PHÁT */}
          <div className="col-span-2 space-y-4">
            {/* Ô QUÉT THẺ (Chỉ hiện khi là Nhân viên, hoặc hiện mờ để quẹt thẻ khách) */}
            <div className={`rounded-xl p-4 border-2 transition ${customerType === "EMPLOYEE" ? "bg-emerald-900/30 border-emerald-500" : "bg-slate-800 border-slate-600"}`}>
              <div className={`text-xs mb-2 font-semibold ${customerType === "EMPLOYEE" ? "text-emerald-400" : "text-slate-400"}`}>
                ⚡ QUẸT THẺ NHÂN VIÊN (Tự động Enter)
              </div>
              <input
                ref={inputRef}
                type="text"
                onKeyDown={handleScanKeyDown}
                className="w-full bg-transparent border-0 outline-none text-2xl font-mono placeholder:text-slate-600 text-white"
                placeholder="Quẹt thẻ tại đây..."
                autoFocus
              />
              {scanBuffer && (
                <div className="text-xs text-emerald-400 mt-1 font-mono">→ {scanBuffer}</div>
              )}
            </div>

            {/* NÚT PHÁT CƠM */}
            <button
              onClick={() => submitTransaction()}
              disabled={isSubmitting}
              className={`w-full h-40 rounded-2xl text-3xl font-black shadow-lg transition active:scale-95 disabled:opacity-50 flex flex-col items-center justify-center gap-2
                ${customerType === "EMPLOYEE" ? "bg-emerald-500 hover:bg-emerald-400 text-slate-900" : "bg-blue-600 hover:bg-blue-500 text-white"}`}
            >
              {isSubmitting ? "⏳ ĐANG LƯU..." : (
                <>
                  <Utensils size={40} />
                  PHÁT 1 SUẤT
                </>
              )}
            </button>
          </div>
        </div>

        {/* THÔNG BÁO */}
        {toastMsg.text && (
          <div className={`mt-6 p-4 rounded-xl text-center font-bold text-lg animate-pulse ${toastMsg.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
            {toastMsg.text}
          </div>
        )}

      </div>
    </div>
  );
}
````

## File: src/features/pos-sync/PosAndKitchenHub.jsx
````javascript
import { useState } from 'react';
import { 
  RefreshCw, Wifi, WifiOff, Monitor, FileText, CheckCircle2, 
  Coffee, Utensils, ShoppingCart, Stethoscope, Store, Package, ChefHat, AlertTriangle
} from 'lucide-react';

const formatVND = (amount) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

const mockKitchenProgress = [
  { name: 'Cơm', current: 520, total: 700, color: 'bg-blue-500' },
  { name: 'Phở', current: 580, total: 700, color: 'bg-emerald-500' },
  { name: 'Bún chả', current: 310, total: 400, color: 'bg-amber-500' },
  { name: 'Cháo', current: 340, total: 400, color: 'bg-purple-500' },
];

const mockDevices = [
  // TẦNG 1
  { id: 'POS-T1-MART', name: 'Siêu thị Tiện ích T1', floor: 1, type: 'mart', status: 'online', revenue: 12500000, orders: 145, lastSync: '2 giây trước' },
  
  // TẦNG 2
  { id: 'POS-T2-01', name: 'POS Ẩm thực T2 - Máy 1', floor: 2, type: 'canteen', status: 'online', revenue: 4500000, orders: 80, lastSync: 'Vừa xong' },
  { id: 'POS-T2-02', name: 'POS Ẩm thực T2 - Máy 2', floor: 2, type: 'canteen', status: 'online', revenue: 3800000, orders: 70, lastSync: '1 giây trước' },
  { id: 'POS-T2-03', name: 'POS Ẩm thực T2 - Máy 3', floor: 2, type: 'canteen', status: 'offline', revenue: 0, orders: 0, lastSync: 'Queue: 5 bill' },
  { id: 'VEND-T2-01', name: 'Tủ nước tự động 1', floor: 2, type: 'vending', status: 'online', revenue: 1200000, orders: 60, lastSync: '5 giây trước', stock: 75, stockDetail: '150/200 chai' },
  { id: 'VEND-T2-02', name: 'Tủ nước tự động 2', floor: 2, type: 'vending', status: 'warning', revenue: 800000, orders: 40, lastSync: '10 giây trước', stock: 15, stockDetail: '30/200 chai' },

  // TẦNG 4
  { id: 'POS-T4-VIP', name: 'Phòng cơm Y Bác sỹ', floor: 4, type: 'vip', status: 'online', revenue: 5600000, orders: 50, lastSync: 'Vừa xong' },
  { id: 'POS-T4-CAFE', name: 'Quầy Cafe T4', floor: 4, type: 'canteen', status: 'online', revenue: 2800000, orders: 70, lastSync: 'Vừa xong' },
  { id: 'POS-T4-MART', name: 'Siêu thị Mini T4', floor: 4, type: 'mart', status: 'online', revenue: 8600000, orders: 110, lastSync: '3 giây trước' },
  { id: 'POS-T4-FOOD', name: 'Quầy Cơm/Phở/Chay T4', floor: 4, type: 'canteen', status: 'online', revenue: 4200000, orders: 95, lastSync: '1 giây trước' },
];

export default function PosAndKitchenHub() {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500);
  };

  const onlineCount = mockDevices.filter(d => d.status === 'online').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Trung tâm Điều phối Hầm B1 & POS</h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md"><Wifi size={14}/> 8 POS + 2 Tủ: {onlineCount}/10 Online</span>
          </p>
        </div>
        <button onClick={handleForceSync} disabled={isSyncing} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm disabled:opacity-70">
          <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /> 
          {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Toàn hệ thống'}
        </button>
      </div>

      {/* KHỐI 1: TIẾN ĐỘ BẾP TRUNG TÂM B1 */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <ChefHat className="text-orange-500" /> Tiến độ Sản xuất Bếp Trung tâm Hầm B1
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {mockKitchenProgress.map((item, idx) => {
            const percent = Math.round((item.current / item.total) * 100);
            return (
              <div key={idx}>
                <div className="flex justify-between items-end mb-2">
                  <span className="font-bold text-slate-700">{item.name}</span>
                  <span className="text-sm font-semibold text-slate-500">{item.current} / {item.total} suất</span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color} transition-all duration-500`} style={{ width: `${percent}%` }}></div>
                </div>
                <p className="text-right text-xs font-bold mt-1 text-slate-400">{percent}%</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* KHỐI 2: SƠ ĐỒ THIẾT BỊ THEO TẦNG */}
      <div className="space-y-8">
        {[1, 2, 4].map(floor => {
          const floorDevices = mockDevices.filter(d => d.floor === floor);
          return (
            <div key={floor}>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-slate-800 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold">{floor}</div>
                <h2 className="text-lg font-bold text-slate-800">Tầng {floor}</h2>
                <div className="flex-1 h-px bg-slate-200 ml-2"></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {floorDevices.map(device => <DeviceCard key={device.id} device={device} />)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DeviceCard({ device }) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  const getIcon = () => {
    switch (device.type) {
      case 'mart': return <ShoppingCart size={20} className="text-purple-600" />;
      case 'vending': return <Package size={20} className="text-orange-600" />;
      case 'vip': return <Stethoscope size={20} className="text-pink-600" />;
      default: return <Utensils size={20} className="text-blue-600" />;
    }
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-5 flex flex-col relative overflow-hidden transition hover:shadow-md ${isOffline ? 'border-red-200' : 'border-slate-200'}`}>
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isOnline ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-red-500'}`}></div>
      
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-lg ${isOffline ? 'bg-red-50' : 'bg-slate-50'}`}>{getIcon()}</div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">{device.name}</h3>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5">{device.id}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs mb-4">
        {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
        <span className={`font-medium ${isOnline ? 'text-slate-500' : 'text-red-500'}`}>{device.lastSync}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Doanh thu ca</p>
          <p className="font-bold text-slate-800 text-sm">{formatVND(device.revenue)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Đã bán</p>
          <p className="font-bold text-slate-800 text-sm">{device.orders} <span className="text-xs text-slate-400 font-normal">đơn</span></p>
        </div>
      </div>

      {device.type === 'vending' && (
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">Tồn kho: {device.stockDetail}</span>
            <span className={`font-bold ${isWarning ? 'text-red-600' : 'text-emerald-600'}`}>{device.stock}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className={`h-full ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${device.stock}%` }}></div>
          </div>
          {isWarning && (
            <button className="w-full mt-2 bg-red-50 text-red-600 border border-red-200 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition flex items-center justify-center gap-1">
              <AlertTriangle size={14} /> Cần nạp thêm nước
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 mt-auto pt-4 border-t border-slate-100">
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition" title="Mở màn hình POS">
          <Monitor size={16} />
          <span className="text-[10px] font-semibold">Mở POS</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 transition" title="Xem bill vừa bán">
          <FileText size={16} />
          <span className="text-[10px] font-semibold">Xem Bill</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition" title="Chốt ca (Z-Report)">
          <CheckCircle2 size={16} />
          <span className="text-[10px] font-semibold">Chốt ca</span>
        </button>
      </div>
    </div>
  );
}
````

## File: src/features/pos-sync/PosSyncHub.jsx
````javascript
import { useState } from 'react';
import { 
  RefreshCw, Wifi, WifiOff, Monitor, Play, FileText, 
  RotateCcw, AlertTriangle, Coffee, Utensils, ShoppingCart, 
  Stethoscope, Truck, CheckCircle2, ChevronRight
} from 'lucide-react';

const formatVND = (amount) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

// ==========================================
// MOCK DATA THIẾT BỊ ĐIỂM BÁN
// ==========================================
const mockDevices = [
  // TẦNG 1
  { id: 'POS-T1-MART', name: 'Siêu thị Tiện ích T1', floor: 1, type: 'mart', status: 'online', revenue: 12500000, orders: 145, lastSync: '2 giây trước', timeBadge: 'all' },
  
  // TẦNG 2
  { id: 'POS-T2-CAFE', name: 'Quầy Cafe & Nước ép', floor: 2, type: 'canteen', status: 'online', revenue: 3400000, orders: 85, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'VEND-T2-01', name: 'Tủ nước tự động 1', floor: 2, type: 'vending', status: 'online', revenue: 1200000, orders: 60, lastSync: '5 giây trước', stock: 75, stockDetail: '150/200 chai', timeBadge: 'all' },
  { id: 'VEND-T2-02', name: 'Tủ nước tự động 2', floor: 2, type: 'vending', status: 'warning', revenue: 800000, orders: 40, lastSync: '10 giây trước', stock: 15, stockDetail: '30/200 chai', timeBadge: 'all' },
  { id: 'POS-T2-CHAO', name: 'Quầy Cháo', floor: 2, type: 'canteen', status: 'online', revenue: 2100000, orders: 42, lastSync: '1 giây trước', timeBadge: 'all' },
  { id: 'POS-T2-BUNCHA', name: 'Quầy Bún Chả', floor: 2, type: 'canteen', status: 'online', revenue: 4500000, orders: 90, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'POS-T2-COMPHO', name: 'Quầy Bún-Phở & Cơm', floor: 2, type: 'canteen', status: 'offline', revenue: 0, orders: 0, lastSync: 'Mất kết nối (Queue: 3)', timeBadge: 'partial' },

  // TẦNG 4
  { id: 'POS-T4-MART', name: 'Siêu thị Tiện ích T4', floor: 4, type: 'mart', status: 'online', revenue: 8600000, orders: 110, lastSync: '3 giây trước', timeBadge: 'all' },
  { id: 'POS-T4-CAFE', name: 'Quầy Cafe T4', floor: 4, type: 'canteen', status: 'online', revenue: 2800000, orders: 70, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'POS-T4-COM', name: 'Quầy Cơm thường T4', floor: 4, type: 'canteen', status: 'online', revenue: 0, orders: 120, lastSync: '1 giây trước', timeBadge: 'partial', transferInfo: { received: 350, remaining: 30 } },
  { id: 'POS-T4-VIP', name: 'Quầy Cơm VIP Y Bác sỹ', floor: 4, type: 'canteen', status: 'online', revenue: 5600000, orders: 50, lastSync: 'Vừa xong', timeBadge: 'partial' },
  { id: 'POS-T4-CHAY', name: 'Quầy Đồ ăn Chay', floor: 4, type: 'canteen', status: 'online', revenue: 1400000, orders: 35, lastSync: '2 giây trước', timeBadge: 'all' },
];

export default function PosSyncHub() {
  const [activeFloor, setActiveFloor] = useState('all');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500); // Giả lập đồng bộ 1.5s
  };

  const filteredDevices = activeFloor === 'all' 
    ? mockDevices 
    : mockDevices.filter(d => d.floor === Number(activeFloor));

  const onlineCount = mockDevices.filter(d => d.status === 'online').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            Trung tâm Điều phối Điểm bán
          </h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md"><Wifi size={14}/> WebSocket Server: Online</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleForceSync} 
            disabled={isSyncing}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm disabled:opacity-70"
          >
            <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /> 
            {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Tất cả'}
          </button>
        </div>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Thiết bị Online</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-black text-emerald-600">{onlineCount}</p>
            <p className="text-lg text-slate-400 font-medium mb-0.5">/ {mockDevices.length} máy</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Đơn đồng bộ hôm nay</p>
          <p className="text-3xl font-black text-slate-800">{mockDevices.reduce((sum, d) => sum + d.orders, 0).toLocaleString()} <span className="text-sm font-medium text-slate-500">đơn</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Cơm chuyển T2 ➔ T4</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-black text-blue-600">350</p>
            <p className="text-lg text-slate-400 font-medium mb-0.5">/ 400 suất</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-2 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Cảnh báo tủ nước</p>
          <p className="text-3xl font-black text-red-600">1 <span className="text-sm font-medium text-red-500">tủ sắp hết</span></p>
        </div>
      </div>

      {/* BỘ LỌC TẦNG */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {['all', '1', '2', '4'].map(floor => (
          <button
            key={floor}
            onClick={() => setActiveFloor(floor)}
            className={`px-5 py-2 rounded-lg text-sm font-bold transition ${
              activeFloor === floor 
                ? 'bg-slate-800 text-white shadow-md' 
                : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
            }`}
          >
            {floor === 'all' ? 'Tất cả' : `Tầng ${floor}`}
          </button>
        ))}
      </div>

      {/* LƯỚI THIẾT BỊ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredDevices.map(device => (
          <DeviceCard key={device.id} device={device} />
        ))}
      </div>
    </div>
  );
}

// Component Con: Card Thiết bị
function DeviceCard({ device }) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  // Icon theo loại quầy
  const getIcon = () => {
    switch (device.type) {
      case 'mart': return <ShoppingCart size={20} className="text-purple-600" />;
      case 'vending': return <Package size={20} className="text-orange-600" />;
      case 'canteen': return device.id.includes('VIP') ? <Stethoscope size={20} className="text-pink-600" /> : <Utensils size={20} className="text-blue-600" />;
      default: return <Monitor size={20} />;
    }
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-5 flex flex-col relative overflow-hidden transition hover:shadow-md ${isOffline ? 'border-red-200' : 'border-slate-200'}`}>
      {/* Thanh trạng thái bên trái */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isOnline ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-red-500'}`}></div>
      
      {/* Header Card */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-lg ${isOffline ? 'bg-red-50' : 'bg-slate-50'}`}>
            {getIcon()}
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">{device.name}</h3>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5">{device.id}</p>
          </div>
        </div>
        {/* Badge Khung giờ */}
        {device.timeBadge === 'partial' ? (
          <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">Trưa & Tối</span>
        ) : (
          <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">Cả ngày</span>
        )}
      </div>

      {/* Trạng thái Đồng bộ */}
      <div className="flex items-center gap-1.5 text-xs mb-4">
        {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
        <span className={`font-medium ${isOnline ? 'text-slate-500' : 'text-red-500'}`}>{device.lastSync}</span>
      </div>

      {/* Thông tin Doanh thu / Đơn hàng */}
      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Doanh thu ca</p>
          <p className="font-bold text-slate-800 text-sm">{formatVND(device.revenue)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Đã bán</p>
          <p className="font-bold text-slate-800 text-sm">{device.orders} <span className="text-xs text-slate-400 font-normal">đơn</span></p>
        </div>
      </div>

      {/* ĐẶC THÙ TỪNG LOẠI THIẾT BỊ */}
      {device.type === 'vending' && (
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">Tồn kho: {device.stockDetail}</span>
            <span className={`font-bold ${isWarning ? 'text-red-600' : 'text-emerald-600'}`}>{device.stock}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className={`h-full ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${device.stock}%` }}></div>
          </div>
          {isWarning && (
            <button className="w-full mt-2 bg-red-50 text-red-600 border border-red-200 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition flex items-center justify-center gap-1">
              <RotateCcw size={14} /> Lập phiếu nạp nước
            </button>
          )}
        </div>
      )}

      {device.transferInfo && (
        <div className="mb-4 bg-blue-50 border border-blue-100 p-3 rounded-xl">
          <div className="flex justify-between items-center mb-2 text-xs">
            <span className="text-blue-700 font-semibold">Đã nhận từ T2:</span>
            <span className="font-bold text-blue-800">{device.transferInfo.received} / 400 suất</span>
          </div>
          <div className="flex justify-between items-center mb-3 text-xs">
            <span className="text-blue-700 font-semibold">Còn lại tại quầy:</span>
            <span className="font-bold text-blue-800">{device.transferInfo.remaining} suất</span>
          </div>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1">
            <Truck size={14} /> Yêu cầu tiếp cơm từ T2
          </button>
        </div>
      )}

      {/* Nút thao tác nhanh */}
      <div className="grid grid-cols-3 gap-2 mt-auto pt-4 border-t border-slate-100">
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition" title="Mở màn hình POS">
          <Monitor size={16} />
          <span className="text-[10px] font-semibold">Mở POS</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 transition" title="Xem bill vừa bán">
          <FileText size={16} />
          <span className="text-[10px] font-semibold">Xem Bill</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition" title="Chốt ca (Z-Report)">
          <CheckCircle2 size={16} />
          <span className="text-[10px] font-semibold">Chốt ca</span>
        </button>
      </div>
    </div>
  );
}
````

## File: src/features/pricing/PriceHistoryManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  Tag, Plus, Search, LineChart as LineChartIcon, RefreshCw, X, Save
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};

export default function PriceHistoryManager() {
  const { ingredientPrices } = useERP();
  const [suppliers, setSuppliers] = useState([]);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);

  // State cho Form
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ supplier_id: '', ingredient_key: '', price: '', effective_date: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);

  // State cho Biểu đồ
  const [selectedIngredient, setSelectedIngredient] = useState('thit_nac');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resSup, resPrice] = await Promise.all([
        supabase.from('suppliers').select('*'),
        supabase.from('supplier_prices').select('*').order('effective_date', { ascending: true })
      ]);
      if (resSup.error) throw resSup.error;
      if (resPrice.error) throw resPrice.error;
      setSuppliers(resSup.data || []);
      setPrices(resPrice.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Xử lý dữ liệu cho Biểu đồ
  const chartData = useMemo(() => {
    const filtered = prices.filter(p => p.ingredient_key === selectedIngredient);
    const groupedByDate = {};
    
    filtered.forEach(p => {
      if (!groupedByDate[p.effective_date]) groupedByDate[p.effective_date] = { date: p.effective_date };
      const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
      if (sup) {
        groupedByDate[p.effective_date][sup.supplier_name] = p.price;
      }
    });

    return Object.values(groupedByDate).map(item => ({
      ...item,
      date: formatDate(item.date)
    }));
  }, [prices, selectedIngredient, suppliers]);

  const uniqueSuppliers = useMemo(() => {
    const supplierNames = new Set();
    prices.filter(p => p.ingredient_key === selectedIngredient).forEach(p => {
      const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
      if (sup) supplierNames.add(sup.supplier_name);
    });
    return Array.from(supplierNames);
  }, [prices, selectedIngredient, suppliers]);

  const handleSave = async () => {
    if (!form.supplier_id || !form.ingredient_key || !form.price) {
      return alert('Vui lòng nhập đầy đủ thông tin!');
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('supplier_prices').insert([{
        supplier_id: form.supplier_id,
        ingredient_key: form.ingredient_key,
        price: Number(form.price),
        effective_date: form.effective_date
      }]);
      if (error) throw error;
      alert('Thêm báo giá thành công!');
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Tag className="w-7 h-7 text-blue-600" /> Bảng Báo giá & Biến động
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Theo dõi lịch sử giá mua của từng Nhà cung cấp</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Báo giá
          </button>
        </div>
      </div>

      {/* BIỂU ĐỒ BIẾN ĐỘNG GIÁ */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-6">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <LineChartIcon className="w-5 h-5 text-blue-600" /> Biểu đồ biến động giá
          </h3>
          <select 
            className="mt-2 md:mt-0 px-4 py-2 border border-slate-300 rounded-lg text-sm font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedIngredient}
            onChange={e => setSelectedIngredient(e.target.value)}
          >
            {Object.entries(ingredientPrices).map(([key, ing]) => (
              <option key={key} value={key}>{ing.name}</option>
            ))}
          </select>
        </div>
        
        <div className="h-80 w-full">
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-400 italic">Chưa có dữ liệu báo giá cho mặt hàng này.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(val) => val / 1000 + 'k'} />
                <Tooltip formatter={(value) => formatMoney(value)} />
                <Legend />
                {uniqueSuppliers.map((supName, idx) => (
                  <Line 
                    key={supName} 
                    type="monotone" 
                    dataKey={supName} 
                    stroke={COLORS[idx % COLORS.length]} 
                    strokeWidth={3}
                    dot={{ r: 4 }} 
                    activeDot={{ r: 8 }} 
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* MODAL THÊM BÁO GIÁ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Tag className="w-5 h-5 text-blue-400"/> Ghi nhận Báo giá</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhà cung cấp</label>
                <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}>
                  <option value="">-- Chọn NCC --</option>
                  {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nguyên liệu</label>
                <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.ingredient_key} onChange={e => setForm({...form, ingredient_key: e.target.value})}>
                  <option value="">-- Chọn mặt hàng --</option>
                  {Object.entries(ingredientPrices).map(([key, ing]) => (
                    <option key={key} value={key}>{ing.name} ({ing.unit})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Đơn giá (VNĐ)</label>
                  <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày áp dụng</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.effective_date} onChange={e => setForm({...form, effective_date: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/products/ProductManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  Package, Plus, Search, Edit2, Trash2, X, Save,
  AlertTriangle, RefreshCw, Calendar, Barcode, DollarSign
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const CATEGORIES = {
  DRINK: { label: 'Nước ngọt', color: 'bg-blue-100 text-blue-700' },
  SNACK: { label: 'Bánh kẹo', color: 'bg-amber-100 text-amber-700' },
  DAIRY: { label: 'Sữa & Từ sữa', color: 'bg-emerald-100 text-emerald-700' },
  FMCG: { label: 'Đồ khô / Gia vị', color: 'bg-slate-200 text-slate-700' },
};

const EMPTY_FORM = {
  sku: '', product_name: '', category: 'DRINK', unit: 'Lon',
  import_price: '', selling_price: '', stock_quantity: '', min_stock: '10',
  expiry_date: '', status: 'ACTIVE'
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function ProductManager() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  // Fetch Data
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  // Filters
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.product_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = filterCat === 'ALL' || p.category === filterCat;
      return matchSearch && matchCat;
    });
  }, [products, searchTerm, filterCat]);

  // KPIs
  const kpis = useMemo(() => {
    const totalValue = products.reduce((sum, p) => sum + (p.stock_quantity * p.import_price), 0);
    const lowStockCount = products.filter(p => p.stock_quantity <= p.min_stock).length;
    
    // Cảnh báo cận Date (Dưới 30 ngày)
    const today = new Date();
    const nearExpiryCount = products.filter(p => {
      if (!p.expiry_date) return false;
      const exp = new Date(p.expiry_date);
      const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    }).length;

    return { totalValue, lowStockCount, nearExpiryCount, totalProducts: products.length };
  }, [products]);

  // Actions
  const handleSave = async () => {
    if (!form.sku || !form.product_name || !form.selling_price) {
      return alert('Vui lòng nhập Mã SKU, Tên hàng và Giá bán!');
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        import_price: Number(form.import_price) || 0,
        selling_price: Number(form.selling_price) || 0,
        stock_quantity: Number(form.stock_quantity) || 0,
        min_stock: Number(form.min_stock) || 10,
        expiry_date: form.expiry_date || null,
      };

      if (editingId) {
        const { error } = await supabase.from('products').update(payload).eq('product_id', editingId);
        if (error) throw error;
        alert('Cập nhật hàng hóa thành công!');
      } else {
        const { error } = await supabase.from('products').insert([payload]);
        if (error) throw error;
        alert('Thêm hàng hóa thành công!');
      }
      
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const { error } = await supabase.from('products').delete().eq('product_id', deleteTarget.product_id);
      if (error) throw error;
      alert('Đã xóa hàng hóa!');
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      alert("Lỗi khi xóa: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-7 h-7 text-blue-600" /> Hàng hóa Siêu thị
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý danh mục FMCG, Đồ uống & Bánh kẹo cho POS T1 & T4</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchProducts} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 disabled:opacity-50 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button 
            onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Thêm Hàng hóa
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex justify-between">Tổng mặt hàng <Package className="w-4 h-4 text-slate-400"/></div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{kpis.totalProducts}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex justify-between">Giá trị tồn kho <DollarSign className="w-4 h-4 text-blue-500"/></div>
          <div className="text-xl font-bold text-blue-600 mt-1">{formatMoney(kpis.totalValue)}</div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-600 uppercase flex justify-between">Sắp hết hàng <AlertTriangle className="w-4 h-4 text-amber-500"/></div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{kpis.lowStockCount} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 shadow-sm">
          {/* ĐÃ SỬA LỖI PARSE TẠI ĐÂY: &lt;30 ngày */}
          <div className="text-xs font-bold text-rose-600 uppercase flex justify-between">Cận Date (&lt;30 ngày) <Calendar className="w-4 h-4 text-rose-500"/></div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{kpis.nearExpiryCount} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-lg overflow-x-auto">
          <button onClick={() => setFilterCat('ALL')} className={`px-4 py-1.5 rounded-md text-sm font-bold whitespace-nowrap transition ${filterCat === 'ALL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Tất cả</button>
          {Object.entries(CATEGORIES).map(([key, val]) => (
            <button key={key} onClick={() => setFilterCat(key)} className={`px-4 py-1.5 rounded-md text-sm font-bold whitespace-nowrap transition ${filterCat === key ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>
              {val.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm theo Tên hoặc Mã vạch (SKU)..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã vạch (SKU)</th>
                <th className="px-4 py-3 font-semibold">Tên hàng hóa</th>
                <th className="px-4 py-3 font-semibold">Phân loại</th>
                <th className="px-4 py-3 font-semibold text-right">Giá nhập</th>
                <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
                <th className="px-4 py-3 font-semibold text-center">Tồn kho</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn sử dụng</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="8" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredProducts.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-slate-500">Không tìm thấy hàng hóa nào.</td></tr>
              ) : filteredProducts.map(p => {
                const cat = CATEGORIES[p.category] || CATEGORIES.FMCG;
                const isLowStock = p.stock_quantity <= p.min_stock;
                
                // Check expiry
                let expiryColor = 'text-slate-600';
                let isNearExpiry = false;
                if (p.expiry_date) {
                  const daysLeft = Math.ceil((new Date(p.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                  if (daysLeft <= 30) { expiryColor = 'text-rose-600 font-bold'; isNearExpiry = true; }
                  else if (daysLeft <= 60) { expiryColor = 'text-amber-600 font-bold'; }
                }

                return (
                  <tr key={p.product_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 flex items-center gap-1">
                      <Barcode className="w-3.5 h-3.5"/> {p.sku}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">{p.product_name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${cat.color}`}>{cat.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatMoney(p.import_price)}</td>
                    <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(p.selling_price)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${isLowStock ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                        {p.stock_quantity} {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs ${expiryColor} ${isNearExpiry ? 'bg-rose-50 px-2 py-1 rounded border border-rose-200' : ''}`}>
                        {p.expiry_date ? formatDate(p.expiry_date) : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setForm(p); setEditingId(p.product_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                      <button onClick={() => setDeleteTarget(p)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Package className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Hàng hóa' : 'Thêm Hàng hóa Mới'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã vạch / SKU <span className="text-red-500">*</span></label>
                <input type="text" className={INPUT_CLS} value={form.sku} onChange={e => setForm({...form, sku: e.target.value})} placeholder="VD: 893500110001" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên hàng hóa <span className="text-red-500">*</span></label>
                <input type="text" className={INPUT_CLS} value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})} placeholder="VD: Nước ngọt Coca" />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                <select className={INPUT_CLS} value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Đơn vị tính</label>
                <input type="text" className={INPUT_CLS} value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} placeholder="VD: Lon, Chai, Hộp, Gói" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá nhập (VNĐ)</label>
                <input type="number" className={INPUT_CLS} value={form.import_price} onChange={e => setForm({...form, import_price: e.target.value})} placeholder="VD: 7500" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ) <span className="text-red-500">*</span></label>
                <input type="number" className={INPUT_CLS} value={form.selling_price} onChange={e => setForm({...form, selling_price: e.target.value})} placeholder="VD: 10000" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số lượng tồn kho</label>
                <input type="number" className={INPUT_CLS} value={form.stock_quantity} onChange={e => setForm({...form, stock_quantity: e.target.value})} placeholder="VD: 100" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tồn kho tối thiểu (Cảnh báo)</label>
                <input type="number" className={INPUT_CLS} value={form.min_stock} onChange={e => setForm({...form, min_stock: e.target.value})} placeholder="VD: 10" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Hạn sử dụng</label>
                <input type="date" className={INPUT_CLS} value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} />
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} {editingId ? 'Cập nhật' : 'Thêm mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Xóa hàng hóa?</h3>
            <p className="text-sm text-slate-600 mb-6">Bạn có chắc muốn xóa <strong>{deleteTarget.product_name}</strong> khỏi hệ thống?</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/qa/InspectionAndPenalty.jsx
````javascript
import { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, Search, Plus, Camera } from 'lucide-react';

const mockViolations = [
  { id: '1', employee: 'Trần Văn B', role: 'Đầu bếp chính', area: 'Hầm B1 - Kho thịt', errorType: 'Mất tem mác thực phẩm sống', rule: 'Quy tắc 01: 100% thực phẩm tươi sống phải có tem ngày nhập, ngày hết hạn.', penalty: 100000, time: '08:30', status: 'Đã xử lý' },
  { id: '2', employee: 'Lê Thị C', role: 'Thu ngân', area: 'Quầy Ẩm thực T2', errorType: 'Khu vực bán hàng bẩn, rác chưa đổ', rule: 'Quy tắc 05: Mặt bàn, khu vực quầy phải sạch sẽ, rác đổ cuối mỗi ca.', penalty: 50000, time: '11:45', status: 'Chờ xác nhận' },
  { id: '3', employee: 'Phạm Văn D', role: 'Tạp vụ', area: 'Kho khô', errorType: 'Sắp xếp hàng hóa lộn xộn', rule: 'Quy tắc 08: Hàng hóa phải xếp ngay ngắn, nguyên tắc FIFO (Nhập trước xuất trước).', penalty: 0, time: '14:15', status: 'Nhắc nhở' },
];

export default function InspectionAndPenalty() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-red-500" /> Nhật ký Kiểm tra & Xử phạt
          </h1>
          <p className="text-sm text-slate-500 mt-1">Ghi nhận vi phạm vệ sinh, tem mác thực phẩm, tác phong của nhân viên trong ca.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
          <Plus size={18} /> Lập Biên bản mới
        </button>
      </div>

      {/* 3 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số vi phạm hôm nay</p>
          <p className="text-3xl font-black text-slate-800">3 <span className="text-sm font-medium text-slate-500">vụ</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-amber-200 bg-amber-50">
          <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Camera size={14}/> Lỗi Hình ảnh / Tem mác</p>
          <p className="text-3xl font-black text-amber-600">2 <span className="text-sm font-medium text-amber-500">vụ</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Tổng tiền phạt dự kiến</p>
          <p className="text-3xl font-black text-red-600">150.000 đ</p>
        </div>
      </div>

      {/* BẢNG DANH SÁCH VI PHẠM */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
              <tr>
                <th className="p-4 w-48">Nhân viên / Khu vực</th>
                <th className="p-4 w-48">Lỗi vi phạm</th>
                <th className="p-4 w-72">Căn cứ theo Quy tắc</th>
                <th className="p-4 text-center">Giờ ghi nhận</th>
                <th className="p-4 text-right">Mức phạt</th>
                <th className="p-4 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {mockViolations.map(v => (
                <tr key={v.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{v.employee} <span className="text-xs font-normal text-slate-500">({v.role})</span></div>
                    <div className="text-xs text-blue-600 font-medium mt-1">{v.area}</div>
                  </td>
                  <td className="p-4 font-semibold text-red-600">{v.errorType}</td>
                  <td className="p-4 text-xs text-slate-500 italic bg-slate-50/50">{v.rule}</td>
                  <td className="p-4 text-center font-bold text-slate-700">{v.time}</td>
                  <td className="p-4 text-right font-black text-red-600">
                    {v.penalty > 0 ? `-${v.penalty.toLocaleString()} đ` : 'Nhắc nhở'}
                  </td>
                  <td className="p-4 text-center">
                    {v.status === 'Đã xử lý' ? <span className="text-emerald-600 text-xs font-bold">● Đã xử lý</span> :
                     v.status === 'Chờ xác nhận' ? <span className="text-amber-600 text-xs font-bold">● Chờ xác nhận</span> :
                     <span className="text-slate-500 text-xs font-bold">● Nhắc nhở</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL LẬP BIÊN BẢN */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Lập Biên bản Vi phạm</h2>
                <p className="text-slate-300 text-sm mt-1">Ghi nhận lỗi và áp dụng mức phạt theo quy định</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Nhân viên vi phạm</label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5">
                    <option>Trần Văn B (Đầu bếp)</option>
                    <option>Lê Thị C (Thu ngân)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khu vực xảy ra</label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5">
                    <option>Hầm B1 - Kho thịt</option>
                    <option>Hầm B1 - Khu sơ chế</option>
                    <option>Quầy Ẩm thực Tầng 2</option>
                    <option>Quầy Cơm Tầng 4</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Lỗi vi phạm (Theo bảng quy tắc)</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold text-red-600">
                  <option>Mất tem mác thực phẩm sống (Phạt 100.000đ)</option>
                  <option>Khu vực bán hàng bẩn (Phạt 50.000đ)</option>
                  <option>Không đội mũ, đeo khẩu trang (Phạt 50.000đ)</option>
                  <option>Sắp xếp kho lộn xộn (Nhắc nhở)</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Hình ảnh bằng chứng (Tùy chọn)</label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 bg-slate-50 hover:bg-slate-100 transition cursor-pointer">
                  <Camera size={32} className="mb-2" />
                  <span className="text-sm font-semibold">Bấm để tải ảnh lên hoặc Kéo thả ảnh</span>
                  <span className="text-xs mt-1">Hỗ trợ JPG, PNG (Tối đa 5MB)</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú thêm của Quản lý</label>
                <textarea rows="2" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Đã nhắc nhở và yêu cầu dán lại tem ngay lập tức..."></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">Hủy</button>
              <button className="px-6 py-2 text-sm font-bold text-white bg-red-600 rounded-lg">Lưu Biên bản</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/reports/PLReport.tsx
````typescript
import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function PLReport() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleCalculate() {
    setLoading(true);
    // Gọi hàm SQL tính P&L vừa tạo
    const { data: result, error } = await supabase.rpc('fn_close_daily_pl', { 
      p_date: reportDate 
    });
    
    if (error) {
      alert("Lỗi: " + error.message);
    } else {
      setData(result);
    }
    setLoading(false);
  }

  const isProfit = data && data.net_profit >= 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-4xl">
        
        {/* THANH ĐIỀU KHIỂN */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6 flex items-end gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1">Chọn ngày chốt sổ</label>
            <input 
              type="date" 
              value={reportDate} 
              onChange={e => setReportDate(e.target.value)}
              className="border border-slate-300 rounded-lg p-2.5 w-48"
            />
          </div>
          <button 
            onClick={handleCalculate} 
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg transition"
          >
            {loading ? 'Đang tính...' : '📊 Tính Lãi / Lỗ'}
          </button>
        </div>

        {/* KẾT QUẢ BÁO CÁO */}
        {!data ? (
          <div className="bg-white p-10 rounded-2xl text-center text-slate-400 border border-slate-200">
            Chọn ngày và bấm "Tính Lãi / Lỗ" để xem báo cáo P&L
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className={`p-6 text-white ${isProfit ? 'bg-emerald-600' : 'bg-red-600'}`}>
              <h2 className="text-xl font-bold mb-1">Báo cáo P&L ngày {reportDate}</h2>
              <div className="text-4xl font-black mt-4">
                {isProfit ? '+' : ''}{Number(data.net_profit).toLocaleString('vi-VN')} đ
              </div>
              <p className="opacity-90 mt-1">{isProfit ? 'Lợi nhuận ròng' : 'Thua lỗ'}</p>
            </div>

            <div className="p-6 grid grid-cols-2 gap-x-12 gap-y-4">
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Doanh thu (có VAT):</span>
                <span className="font-bold">{Number(data.gross_revenue).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Doanh thu thuần:</span>
                <span className="font-bold">{Number(data.net_revenue).toLocaleString('vi-VN')} đ</span>
              </div>

              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Chi phí Nguyên liệu:</span>
                <span className="font-bold text-red-500">-{Number(data.food_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Tỷ lệ Food Cost:</span>
                <span className={`font-bold ${data.food_cost_rate > 49 ? 'text-red-500' : 'text-emerald-500'}`}>
                  {Number(data.food_cost_rate).toFixed(1)}%
                </span>
              </div>

              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Chi phí Nhân công:</span>
                <span className="font-bold text-red-500">-{Number(data.labor_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Điện / Nước / Gas:</span>
                <span className="font-bold text-red-500">-{Number(data.utility_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              
              <div className="border-b pb-2 flex justify-between col-span-2">
                <span className="text-slate-600">Khấu hao thiết bị:</span>
                <span className="font-bold text-red-500">-{Number(data.depreciation).toLocaleString('vi-VN')} đ</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
````

## File: src/features/schedule/ScheduleManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, X, Users,
  Sun, Sunset, Moon, Save
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const getMonday = (d) => {
  d = new Date(d);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};
const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
const formatDateStr = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
};
const formatDateDisplay = (date) => {
  const d = new Date(date);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};

const SHIFT_TYPES = {
  MORNING: { label: 'Ca Sáng', icon: Sun, color: 'bg-amber-100 text-amber-700', time: '06:00 - 14:00' },
  AFTERNOON: { label: 'Ca Chiều', icon: Sunset, color: 'bg-blue-100 text-blue-700', time: '14:00 - 22:00' },
  EVENING: { label: 'Ca Tối', icon: Moon, color: 'bg-indigo-100 text-indigo-700', time: '22:00 - 06:00' },
};

export default function ScheduleManager() {
  const [currentMonday, setCurrentMonday] = useState(getMonday(new Date()));
  const [shifts, setShifts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState('');

  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) days.push(addDays(currentMonday, i));
    return days;
  }, [currentMonday]);

  const weekDatesStr = useMemo(() => weekDays.map(formatDateStr), [weekDays]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: uData, error: uError } = await supabase.from('users').select('*').eq('status', 'ACTIVE');
      if (uError) throw uError;
      setUsers(uData || []);

      const start = weekDatesStr[0];
      const end = weekDatesStr[6];
      const { data: sData, error: sError } = await supabase.from('shifts').select('*').gte('shift_date', start).lte('shift_date', end);
      if (sError) throw sError;
      setShifts(sData || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [currentMonday]);

  const handleAssign = async () => {
    if (!selectedUserId) return alert('Vui lòng chọn nhân viên!');
    try {
      const { error } = await supabase.from('shifts').insert([{
        user_id: selectedUserId,
        shift_date: showModal.date,
        shift_type: showModal.type
      }]);
      
      if (error) {
        if (error.code === '23505') alert('Nhân viên này đã được xếp vào ca này rồi!');
        else throw error;
        return;
      }
      setShowModal(null);
      setSelectedUserId('');
      fetchData();
    } catch (err) { alert("Lỗi: " + err.message); }
  };

  const handleRemove = async (shiftId) => {
    if (!window.confirm('Hủy ca trực này của nhân viên?')) return;
    try {
      await supabase.from('shifts').delete().eq('shift_id', shiftId);
      fetchData();
    } catch (err) { alert("Lỗi: " + err.message); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><CalendarDays className="w-7 h-7 text-blue-600" /> Lịch Trực Nhân Sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Xếp ca làm việc và quản lý lịch trực của nhân viên</p>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg shadow-sm p-1">
          <button onClick={() => setCurrentMonday(addDays(currentMonday, -7))} className="p-2 hover:bg-slate-100 rounded-md transition"><ChevronLeft className="w-5 h-5 text-slate-600"/></button>
          <button onClick={() => setCurrentMonday(getMonday(new Date()))} className="px-4 py-1.5 text-sm font-bold text-blue-600 hover:bg-blue-50 rounded-md transition">Tuần này</button>
          <button onClick={() => setCurrentMonday(addDays(currentMonday, 7))} className="p-2 hover:bg-slate-100 rounded-md transition"><ChevronRight className="w-5 h-5 text-slate-600"/></button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="p-3 border border-slate-700 w-32 text-left">Ca trực</th>
                {weekDays.map((day, idx) => {
                  const isToday = formatDateStr(day) === formatDateStr(new Date());
                  return (
                    <th key={idx} className={`p-3 border border-slate-700 text-center min-w-[140px] ${isToday ? 'bg-blue-600' : ''}`}>
                      <div className="text-xs text-slate-300 uppercase">{['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'][idx]}</div>
                      <div className="text-lg font-black">{formatDateDisplay(day)}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {Object.entries(SHIFT_TYPES).map(([typeKey, typeInfo]) => {
                const TypeIcon = typeInfo.icon;
                return (
                  <tr key={typeKey} className="border-b border-slate-200">
                    <td className={`p-3 border-r border-slate-200 align-top ${typeInfo.color.split(' ')[0]}`}>
                      <div className={`font-bold flex items-center gap-2 ${typeInfo.color.split(' ')[1]}`}><TypeIcon className="w-4 h-4" /> {typeInfo.label}</div>
                      <div className="text-[10px] text-slate-500 font-medium mt-1">{typeInfo.time}</div>
                    </td>
                    {weekDatesStr.map(dateStr => {
                      const cellShifts = shifts.filter(s => s.shift_date === dateStr && s.shift_type === typeKey);
                      return (
                        <td key={dateStr} className="p-2 border-r border-slate-200 align-top bg-slate-50/50 hover:bg-slate-50 transition">
                          <div className="space-y-1.5 min-h-[60px]">
                            {cellShifts.map(shift => {
                              const user = users.find(u => u.user_id === shift.user_id);
                              if (!user) return null;
                              return (
                                <div key={shift.shift_id} className="group flex items-center justify-between bg-white px-2 py-1.5 rounded shadow-sm border border-slate-200 text-xs">
                                  <span className="font-semibold text-slate-700 truncate">{user.full_name}</span>
                                  <button onClick={() => handleRemove(shift.shift_id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><X className="w-3.5 h-3.5" /></button>
                                </div>
                              );
                            })}
                            <button onClick={() => setShowModal({ date: dateStr, type: typeKey })} className="w-full py-1.5 border border-dashed border-slate-300 rounded text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition flex items-center justify-center gap-1 text-xs font-semibold"><Plus className="w-3.5 h-3.5" /> Thêm</button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> Xếp Ca</h3>
                <p className="text-xs text-slate-400 mt-0.5">{SHIFT_TYPES[showModal.type].label} • {formatDateDisplay(showModal.date)}</p>
              </div>
              <button onClick={() => setShowModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5">
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase">Chọn nhân viên</label>
              <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                <option value="">-- Chọn nhân viên --</option>
                {users.map(u => (<option key={u.user_id} value={u.user_id}>{u.full_name} ({u.role_code})</option>))}
              </select>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleAssign} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Xếp lịch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/simulation/SimulationDashboard.tsx
````typescript
import { useState, useMemo } from 'react';
import { simulateFoodCost, type SimulationInputs } from './simulationEngine';

export default function SimulationDashboard() {
  const [inputs, setInputs] = useState<SimulationInputs>({
    totalRevenue: 40000000,
    laborCost: 10000000,
    fixedOverhead: 5000000,
    targetFoodCostPercent: 35,
    items: [
      { id: 'PROTEIN', name: 'Thịt & Hải sản', baseCost: 6300000, deltaPercent: 0 },
      { id: 'PRODUCE', name: 'Rau củ quả', baseCost: 2520000, deltaPercent: 0 },
      { id: 'CARBS', name: 'Gạo & Tinh bột', baseCost: 2100000, deltaPercent: 0 },
      { id: 'PANTRY', name: 'Gia vị & Dầu ăn', baseCost: 1680000, deltaPercent: 0 },
      { id: 'PACKAGING', name: 'Bao bì & Tiêu hao', baseCost: 1400000, deltaPercent: 0 }
    ]
  });

  const result = useMemo(() => simulateFoodCost(inputs), [inputs]);

  const handleSliderChange = (id: string, val: number) => {
    setInputs(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === id ? { ...item, deltaPercent: val } : item)
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CỘT TRÁI: SLIDERS */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-800 mb-2">🎛 Giả lập Biến động Giá NVL</h2>
          <p className="text-sm text-slate-500 mb-6">Kéo thanh trượt để xem tác động tức thời</p>
          
          {inputs.items.map(item => (
            <div key={item.id} className="mb-6">
              <div className="flex justify-between mb-2">
                <span className="font-semibold text-slate-700">{item.name}</span>
                <span className={`font-bold px-2 py-0.5 rounded text-sm ${
                  item.deltaPercent > 0 ? 'bg-red-100 text-red-600' : 
                  item.deltaPercent < 0 ? 'bg-emerald-100 text-emerald-600' : 
                  'bg-slate-100 text-slate-500'
                }`}>
                  {item.deltaPercent > 0 ? '+' : ''}{item.deltaPercent}%
                </span>
              </div>
              <input 
                type="range" min="-30" max="50" step="1"
                value={item.deltaPercent}
                onChange={(e) => handleSliderChange(item.id, Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          ))}
        </div>

        {/* CỘT PHẢI: KẾT QUẢ */}
        <div className="space-y-6">
          <div className={`p-6 rounded-2xl shadow-sm border ${
            result.warningLevel === 'CRITICAL' ? 'bg-red-50 border-red-200' : 
            result.warningLevel === 'WARNING' ? 'bg-amber-50 border-amber-200' : 
            'bg-emerald-50 border-emerald-200'
          }`}>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-2 opacity-70">Tỷ lệ Food Cost Mô phỏng</h3>
            <div className="flex items-end gap-3">
              <div className={`text-5xl font-black ${
                result.warningLevel === 'CRITICAL' ? 'text-red-600' : 
                result.warningLevel === 'WARNING' ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {result.foodCostPercent}%
              </div>
              <div className="mb-2 font-medium opacity-60">/ Trần: {inputs.targetFoodCostPercent}%</div>
            </div>
            {result.warningLevel === 'CRITICAL' && <p className="mt-2 text-red-700 font-semibold text-sm">🚨 VƯỢT TRẦN!</p>}
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 border-b pb-2">Chi tiết Tài chính (Ngày)</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Doanh thu:</span>
                <span className="font-bold">{inputs.totalRevenue.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng chi phí NVL:</span>
                <span className="font-bold text-blue-600">{result.totalSimulatedFoodCost.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between pt-2 border-t font-bold text-base">
                <span>Lợi nhuận ròng:</span>
                <span className={result.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                  {result.netProfit.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
````

## File: src/features/simulation/simulationEngine.ts
````typescript
// src/features/simulation/simulationEngine.ts

export type CategoryType = 'PROTEIN' | 'PRODUCE' | 'CARBS' | 'PANTRY' | 'PACKAGING';

export interface CategoryCostItem {
  id: CategoryType;
  name: string;
  baseCost: number;      
  deltaPercent: number;  
}

export interface SimulationInputs {
  items: CategoryCostItem[];
  totalRevenue: number;          
  laborCost: number;             
  fixedOverhead: number;         
  targetFoodCostPercent: number; 
}

export interface CategoryImpact {
  id: CategoryType;
  name: string;
  costDifference: number;     
  impactOnFoodCost: number;   
}

export interface SimulationResult {
  totalBaseFoodCost: number;
  totalSimulatedFoodCost: number;
  foodCostPercent: number;
  grossProfit: number;
  netProfit: number;
  netMarginPercent: number;
  warningLevel: 'SAFE' | 'WARNING' | 'CRITICAL';
  impacts: CategoryImpact[];
}

const safeRound = (value: number, decimals: number = 0): number => {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const simulateFoodCost = (inputs: SimulationInputs): SimulationResult => {
  const { items, totalRevenue, laborCost, fixedOverhead, targetFoodCostPercent } = inputs;

  const totalBaseFoodCost = items.reduce((sum, item) => sum + item.baseCost, 0);
  let totalSimulatedFoodCost = 0;
  const impacts: CategoryImpact[] = [];

  items.forEach((item) => {
    const simCost = item.baseCost * (1 + item.deltaPercent / 100);
    totalSimulatedFoodCost += simCost;
    const costDifference = simCost - item.baseCost;
    
    const impactOnFoodCost = totalRevenue > 0 ? (costDifference / totalRevenue) * 100 : 0;

    impacts.push({
      id: item.id,
      name: item.name,
      costDifference: safeRound(costDifference, 0),
      impactOnFoodCost: safeRound(impactOnFoodCost, 2),
    });
  });

  impacts.sort((a, b) => b.impactOnFoodCost - a.impactOnFoodCost);

  const foodCostPercent = totalRevenue > 0 ? (totalSimulatedFoodCost / totalRevenue) * 100 : 0;
  const grossProfit = totalRevenue - totalSimulatedFoodCost;
  const netProfit = grossProfit - laborCost - fixedOverhead;
  const netMarginPercent = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  let warningLevel: 'SAFE' | 'WARNING' | 'CRITICAL' = 'SAFE';
  if (foodCostPercent > targetFoodCostPercent) {
    warningLevel = 'CRITICAL';
  } else if (foodCostPercent > targetFoodCostPercent * 0.95) {
    warningLevel = 'WARNING';
  }

  return {
    totalBaseFoodCost: safeRound(totalBaseFoodCost, 0),
    totalSimulatedFoodCost: safeRound(totalSimulatedFoodCost, 0),
    foodCostPercent: safeRound(foodCostPercent, 2),
    grossProfit: safeRound(grossProfit, 0),
    netProfit: safeRound(netProfit, 0),
    netMarginPercent: safeRound(netMarginPercent, 2),
    warningLevel,
    impacts
  };
};
````

## File: src/features/staff/StaffManager.tsx
````typescript
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function StaffManager() {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStaff();
  }, []);

  async function fetchStaff() {
    setLoading(true);
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('role_code', { ascending: true });
    if (data) setStaffList(data);
    setLoading(false);
  }

  // Tính tổng quỹ lương thực tế mỗi tháng
  const totalSalary = staffList.reduce((sum, staff) => sum + Number(staff.actual_salary), 0);

  // Hàm đổi màu theo từng phòng ban
  const getDeptColor = (dept: string) => {
    switch (dept) {
      case 'MANAGEMENT': return 'bg-purple-100 text-purple-700';
      case 'COOKING': return 'bg-orange-100 text-orange-700';
      case 'SERVING': return 'bg-blue-100 text-blue-700';
      case 'CLEANING': return 'bg-slate-200 text-slate-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-6xl space-y-6">
        
        {/* THẺ TỔNG QUAN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Tổng số nhân sự</p>
            <p className="text-4xl font-black text-slate-800">{staffList.length} <span className="text-lg text-slate-400 font-normal">người</span></p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Tổng quỹ lương / tháng</p>
            <p className="text-3xl font-bold text-emerald-600">{totalSalary.toLocaleString('vi-VN')} đ</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Đang làm việc</p>
            <p className="text-4xl font-black text-blue-600">
              {staffList.filter(s => s.status === 'ACTIVE').length} <span className="text-lg text-slate-400 font-normal">/ {staffList.length}</span>
            </p>
          </div>
        </div>

        {/* BẢNG DANH SÁCH NHÂN SỰ */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-800 text-white flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold">👥 Hồ sơ Nhân sự</h1>
              <p className="text-slate-300 text-sm mt-1">Phân quyền theo 9 vị trí vận hành bếp</p>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">Đang tải danh sách...</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-600 text-sm border-b">
                <tr>
                  <th className="p-4">Họ và tên</th>
                  <th className="p-4">Chức danh (Role)</th>
                  <th className="p-4">Bộ phận</th>
                  <th className="p-4 text-right">Lương cơ bản</th>
                  <th className="p-4 text-right">Lương thực tế</th>
                  <th className="p-4 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((staff) => (
                  <tr key={staff.user_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-800">{staff.full_name}</td>
                    <td className="p-4 text-sm font-mono text-slate-500">{staff.role_code}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${getDeptColor(staff.department_group)}`}>
                        {staff.department_group}
                      </span>
                    </td>
                    <td className="p-4 text-right text-slate-600">{Number(staff.base_salary).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(staff.actual_salary).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center">
                      {staff.status === 'ACTIVE' ? (
                        <span className="text-emerald-600 text-sm font-semibold">● Đang làm</span>
                      ) : (
                        <span className="text-red-500 text-sm font-semibold">● Nghỉ phép</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
````

## File: src/features/warehouse/WarehouseManager.tsx
````typescript
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function WarehouseManager() {
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Trạng thái form nhập kho
  const [selectedIng, setSelectedIng] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('0');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchIngredients();
  }, []);

  async function fetchIngredients() {
    setLoading(true);
    const { data } = await supabase.from('ingredients').select('*').order('item_name');
    if (data) {
      setIngredients(data);
      if (data.length > 0) {
        setSelectedIng(data[0].ingredient_id);
        setUnitPrice(data[0].standard_price.toString());
      }
    }
    setLoading(false);
  }

  // Khi chọn nguyên liệu khác, tự động điền giá cũ vào ô đơn giá
  const handleIngredientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedIng(id);
    const ing = ingredients.find(i => i.ingredient_id === id);
    if (ing) setUnitPrice(ing.standard_price.toString());
  };

  // Xử lý lưu phiếu nhập kho
  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedIng) return;
    setIsSubmitting(true);

    const totalCost = Number(quantity) * Number(unitPrice);

    try {
      // 1. Tạo phiếu nhập kho tổng
      const { data: txnData, error: txnError } = await supabase
        .from('warehouse_transactions')
        .insert({
          type: 'IN_PURCHASE',
          total_cost: totalCost,
          kcs_status: 'PASSED'
        })
        .select()
        .single();

      if (txnError) throw txnError;

      // 2. Thêm chi tiết phiếu nhập (món gì, số lượng bao nhiêu, giá bao nhiêu)
      const { error: lineError } = await supabase
        .from('warehouse_transaction_lines')
        .insert({
          txn_id: txnData.txn_id,
          ingredient_id: selectedIng,
          quantity: Number(quantity),
          unit_price: Number(unitPrice)
        });

      if (lineError) throw lineError;

      // 3. CẬP NHẬT GIÁ MỚI NHẤT VÀO DANH MỤC NGUYÊN LIỆU
      // (Để các món ăn tự động tính lại giá vốn theo giá thực tế vừa mua)
      await supabase
        .from('ingredients')
        .update({ standard_price: Number(unitPrice) })
        .eq('ingredient_id', selectedIng);

      alert(`Đã nhập ${quantity} kg thành công! Đã cập nhật đơn giá mới.`);
      fetchIngredients(); // Load lại danh sách
      
    } catch (error: any) {
      alert("Lỗi: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-4xl space-y-6">
        
        {/* FORM NHẬP KHO */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 bg-blue-600 text-white">
            <h1 className="text-2xl font-bold">📦 Nhập kho Nguyên vật liệu</h1>
            <p className="text-blue-100 text-sm mt-1">Cập nhật số lượng và giá mua thực tế từ nhà cung cấp</p>
          </div>
          
          <form onSubmit={handleImport} className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-1">
              <label className="text-sm font-medium text-slate-700 block mb-1">Nguyên liệu</label>
              <select value={selectedIng} onChange={handleIngredientChange} className="w-full border border-slate-300 rounded-lg p-2.5">
                {ingredients.map(i => (
                  <option key={i.ingredient_id} value={i.ingredient_id}>{i.item_name} ({i.unit})</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Số lượng nhập</label>
              <input type="number" step="0.1" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5" required />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Đơn giá (VNĐ/đvị)</label>
              <input type="number" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5" required />
            </div>

            <div>
              <button type="submit" disabled={isSubmitting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg transition">
                {isSubmitting ? 'Đang lưu...' : 'Xác nhận Nhập'}
              </button>
            </div>
          </form>
        </div>

        {/* DANH SÁCH NGUYÊN LIỆU HIỆN TẠI */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-bold text-slate-800">Danh mục Nguyên liệu & Giá hiện tại</h2>
          </div>
          {loading ? <div className="p-6 text-center">Đang tải...</div> : (
            <table className="w-full text-left">
              <thead className="bg-white text-slate-500 text-sm border-b">
                <tr>
                  <th className="p-4">Mã NVL</th>
                  <th className="p-4">Tên nguyên liệu</th>
                  <th className="p-4 text-right">Giá nhập hiện tại</th>
                  <th className="p-4 text-center">Đơn vị</th>
                  <th className="p-4 text-center">Tỷ lệ thu hồi</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ing) => (
                  <tr key={ing.ingredient_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4 text-xs font-mono text-slate-400">{ing.item_code}</td>
                    <td className="p-4 font-semibold text-slate-800">{ing.item_name}</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(ing.standard_price).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center text-slate-500">{ing.unit}</td>
                    <td className="p-4 text-center text-slate-500">{(ing.standard_yield_rate * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  );
}
````

## File: src/features/waste/WasteManager.jsx
````javascript
import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity, Plus, Search, Trash2, X, Save,
  RefreshCw, AlertTriangle, Calculator, TrendingDown, FileText
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const REASONS = {
  ROTTEN: { label: 'Hỏng / Úa', color: 'bg-red-100 text-red-700' },
  LEFTOVER: { label: 'Thừa / Bỏ mứa', color: 'bg-amber-100 text-amber-700' },
  SPILLED: { label: 'Rơi vãi / Mất', color: 'bg-orange-100 text-orange-700' },
  OTHER: { label: 'Khác', color: 'bg-slate-100 text-slate-700' },
};

export default function WasteManager() {
  const { ingredientPrices } = useERP(); // KẾT NỐI VỚI ERP CONTEXT ĐỂ LẤY GIÁ

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    waste_date: new Date().toISOString().split('T')[0],
    ingredient_key: '',
    quantity: '',
    reason: 'ROTTEN',
    notes: ''
  });

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('waste_records')
        .select('*')
        .order('waste_date', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRecords(); }, []);

  // Tính toán KPIs
  const kpis = useMemo(() => {
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    
    const monthlyRecords = records.filter(r => {
      const d = new Date(r.waste_date);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    });

    const totalCost = monthlyRecords.reduce((sum, r) => sum + r.estimated_cost, 0);
    const totalItems = monthlyRecords.length;
    
    // Tìm món hao hụt nhiều nhất
    const counts = {};
    monthlyRecords.forEach(r => {
      counts[r.ingredient_key] = (counts[r.ingredient_key] || 0) + r.estimated_cost;
    });
    let topItem = '-';
    let maxCost = 0;
    Object.entries(counts).forEach(([key, cost]) => {
      if (cost > maxCost) { maxCost = cost; topItem = ingredientPrices[key]?.name || key; }
    });

    return { totalCost, totalItems, topItem };
  }, [records, ingredientPrices]);

  // Lọc dữ liệu
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const ingName = ingredientPrices[r.ingredient_key]?.name || '';
      return ingName.toLowerCase().includes(searchTerm.toLowerCase()) || 
             r.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [records, searchTerm, ingredientPrices]);

  // Tính giá vốn của dòng đang nhập
  const currentFormCost = useMemo(() => {
    if (!form.ingredient_key || !form.quantity) return 0;
    const ing = ingredientPrices[form.ingredient_key];
    if (!ing) return 0;
    
    let factor = 1;
    if (ing.unit === 'kg') factor = 1000;
    if (ing.unit === 'lon') factor = 380; // Giả định lon 380g
    
    return (Number(form.quantity) / factor) * ing.price;
  }, [form.ingredient_key, form.quantity, ingredientPrices]);

  // Actions
  const handleSave = async () => {
    if (!form.ingredient_key || !form.quantity || Number(form.quantity) <= 0) {
      return alert('Vui lòng chọn nguyên liệu và nhập số lượng hợp lệ!');
    }

    setSaving(true);
    try {
      const ing = ingredientPrices[form.ingredient_key];
      const payload = {
        waste_date: form.waste_date,
        ingredient_key: form.ingredient_key,
        quantity: Number(form.quantity),
        unit: ing.unit === 'kg' ? 'g' : ing.unit === 'lon' ? 'g' : 'ml', // Đơn vị chi tiết khi hao hụt
        reason: form.reason,
        estimated_cost: currentFormCost,
        notes: form.notes
      };

      const { error } = await supabase.from('waste_records').insert([payload]);
      if (error) throw error;

      alert('Đã ghi nhận hao hụt!');
      setShowModal(false);
      setForm({ waste_date: new Date().toISOString().split('T')[0], ingredient_key: '', quantity: '', reason: 'ROTTEN', notes: '' });
      fetchRecords();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await supabase.from('waste_records').delete().eq('waste_id', deleteTarget.waste_id);
      setDeleteTarget(null);
      fetchRecords();
    } catch (err) {
      alert("Lỗi khi xóa: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Activity className="w-7 h-7 text-rose-600" /> Giám sát Hao hụt
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Ghi nhận nguyên liệu bỏ đi, hỏng hóc để kiểm soát Food Cost</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchRecords} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-semibold hover:bg-rose-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Ghi nhận Hao hụt
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-rose-600 uppercase flex justify-between">Tổng thiệt hại tháng này <TrendingDown className="w-4 h-4 text-rose-500"/></div>
          <div className="text-2xl font-black text-rose-700 mt-1">{formatMoney(kpis.totalCost)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex justify-between">Số lượt ghi nhận <FileText className="w-4 h-4 text-slate-400"/></div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{kpis.totalItems} <span className="text-sm font-normal">lượt</span></div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-600 uppercase flex justify-between">Hao hụt nặng nhất <AlertTriangle className="w-4 h-4 text-amber-500"/></div>
          <div className="text-lg font-bold text-amber-700 mt-1 truncate">{kpis.topItem}</div>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm nguyên liệu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Ngày</th>
                <th className="px-4 py-3 font-semibold">Nguyên liệu</th>
                <th className="px-4 py-3 font-semibold text-right">Số lượng</th>
                <th className="px-4 py-3 font-semibold text-center">Lý do</th>
                <th className="px-4 py-3 font-semibold text-right">Thiệt hại (VNĐ)</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Chưa có dữ liệu hao hụt.</td></tr>
              ) : filteredRecords.map(r => {
                const ing = ingredientPrices[r.ingredient_key] || { name: r.ingredient_key };
                const reason = REASONS[r.reason] || REASONS.OTHER;
                return (
                  <tr key={r.waste_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 text-slate-600">{formatDate(r.waste_date)}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{ing.name}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-700">{r.quantity} {r.unit}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${reason.color}`}>{reason.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600">{formatMoney(r.estimated_cost)}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{r.notes || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setDeleteTarget(r)} className="p-1.5 text-red-500 hover:bg-red-50 rounded transition"><Trash2 className="w-4 h-4"/></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Activity className="w-5 h-5 text-rose-400"/> Ghi nhận Hao hụt</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.waste_date} onChange={e => setForm({...form, waste_date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Lý do</label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})}>
                    {Object.entries(REASONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nguyên liệu</label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.ingredient_key} onChange={e => setForm({...form, ingredient_key: e.target.value})}>
                    <option value="">-- Chọn nguyên liệu --</option>
                    {Object.entries(ingredientPrices).map(([key, ing]) => (
                      <option key={key} value={key}>{ing.name} ({formatMoney(ing.price)}/{ing.unit})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số lượng</label>
                  <input type="number" step="0.1" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: 500" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <textarea rows="2" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: Rau bị úa do để quá lâu..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}></textarea>
              </div>

              {/* Tự động tính tiền thiệt hại */}
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg flex items-center justify-between animate-fadeIn">
                <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
                  <Calculator className="w-4 h-4" /> Chi phí thiệt hại ước tính:
                </div>
                <div className="text-xl font-black text-rose-600">- {formatMoney(currentFormCost)}</div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm flex items-center gap-1 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu phiếu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Xóa ghi nhận?</h3>
            <p className="text-sm text-slate-600 mb-6">Bạn có chắc muốn xóa bản ghi hao hụt này?</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/features/Placeholder.jsx
````javascript
import { Construction } from 'lucide-react';

export default function Placeholder() {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] text-center">
      <div className="bg-amber-100 p-6 rounded-full mb-6">
        <Construction size={64} className="text-amber-600" />
      </div>
      <h1 className="text-3xl font-bold text-slate-800 mb-2">Tính năng đang phát triển</h1>
      <p className="text-slate-500 max-w-md">
        Phân hệ này đang được lập trình. Vui lòng quay lại sau hoặc chọn một mục khác trên thanh Menu bên trái.
      </p>
    </div>
  );
}
````

## File: src/layouts/MainLayout.tsx
````typescript
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ErrorBoundary from '../components/ErrorBoundary';

export default function MainLayout() {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 p-6 overflow-y-auto">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
````

## File: src/lib/supabase.ts
````typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
````

## File: src/App.css
````css
.counter {
  font-size: 16px;
  padding: 5px 10px;
  border-radius: 5px;
  color: var(--accent);
  background: var(--accent-bg);
  border: 2px solid transparent;
  transition: border-color 0.3s;
  margin-bottom: 24px;

  &:hover {
    border-color: var(--accent-border);
  }
  &:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

.hero {
  position: relative;

  .base,
  .framework,
  .vite {
    inset-inline: 0;
    margin: 0 auto;
  }

  .base {
    width: 170px;
    position: relative;
    z-index: 0;
  }

  .framework,
  .vite {
    position: absolute;
  }

  .framework {
    z-index: 1;
    top: 34px;
    height: 28px;
    transform: perspective(2000px) rotateZ(300deg) rotateX(44deg) rotateY(39deg)
      scale(1.4);
  }

  .vite {
    z-index: 0;
    top: 107px;
    height: 26px;
    width: auto;
    transform: perspective(2000px) rotateZ(300deg) rotateX(40deg) rotateY(39deg)
      scale(0.8);
  }
}

#center {
  display: flex;
  flex-direction: column;
  gap: 25px;
  place-content: center;
  place-items: center;
  flex-grow: 1;

  @media (max-width: 1024px) {
    padding: 32px 20px 24px;
    gap: 18px;
  }
}

#next-steps {
  display: flex;
  border-top: 1px solid var(--border);
  text-align: left;

  & > div {
    flex: 1 1 0;
    padding: 32px;
    @media (max-width: 1024px) {
      padding: 24px 20px;
    }
  }

  .icon {
    margin-bottom: 16px;
    width: 22px;
    height: 22px;
  }

  @media (max-width: 1024px) {
    flex-direction: column;
    text-align: center;
  }
}

#docs {
  border-right: 1px solid var(--border);

  @media (max-width: 1024px) {
    border-right: none;
    border-bottom: 1px solid var(--border);
  }
}

#next-steps ul {
  list-style: none;
  padding: 0;
  display: flex;
  gap: 8px;
  margin: 32px 0 0;

  .logo {
    height: 18px;
  }

  a {
    color: var(--text-h);
    font-size: 16px;
    border-radius: 6px;
    background: var(--social-bg);
    display: flex;
    padding: 6px 12px;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    transition: box-shadow 0.3s;

    &:hover {
      box-shadow: var(--shadow);
    }
    .button-icon {
      height: 18px;
      width: 18px;
    }
  }

  @media (max-width: 1024px) {
    margin-top: 20px;
    flex-wrap: wrap;
    justify-content: center;

    li {
      flex: 1 1 calc(50% - 8px);
    }

    a {
      width: 100%;
      justify-content: center;
      box-sizing: border-box;
    }
  }
}

#spacer {
  height: 88px;
  border-top: 1px solid var(--border);
  @media (max-width: 1024px) {
    height: 48px;
  }
}

.ticks {
  position: relative;
  width: 100%;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: -4.5px;
    border: 5px solid transparent;
  }

  &::before {
    left: 0;
    border-left-color: var(--border);
  }
  &::after {
    right: 0;
    border-right-color: var(--border);
  }
}
````

## File: src/App.tsx
````typescript
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ERPProvider } from './contexts/ERPContext';
import { AuthProvider } from './contexts/AuthContext';

import ErrorBoundary from './components/ErrorBoundary';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './features/auth/LoginPage';

// Import tất cả các module
import ExecutiveDashboard from './features/dashboard/ExecutiveDashboard';
import PosTerminal from './features/pos/PosTerminal';
import PosAndKitchenHub from './features/pos-sync/PosAndKitchenHub';
import ClinicalMealsManager from './features/clinical-meals/ClinicalMealsManager';
import FinanceControlSuite from './features/finance/FinanceControlSuite';
import InspectionAndPenalty from './features/qa/InspectionAndPenalty';
import DocumentManager from './features/documents/DocumentManager';
import PayrollManager from './features/payroll/PayrollManager';
import AttendanceManager from './features/attendance/AttendanceManager';
import InventoryProcurementSuite from './features/inventory/InventoryProcurementSuite';
import StaffManager from './features/staff/StaffManager';
import DishBOManager from './features/dishes/DishBOManager';
import MenuOptimizationModule from './features/menu-plan/MenuOptimizationModule';
import ProductManager from './features/products/ProductManager';
import DebtReconciliation from './features/debt/DebtReconciliation';
import ExportManager from './features/inventory/ExportManager';
import DrinkRecipeManager from './features/drinks/DrinkRecipeManager';
import WasteManager from './features/waste/WasteManager';
import StocktakeManager from './features/inventory/StocktakeManager';
import PriceHistoryManager from './features/pricing/PriceHistoryManager';
import PurchaseOrderManager from './features/po/PurchaseOrderManager';
import ExpiryWarningManager from './features/inventory/ExpiryWarningManager';

// Import các module mới
import PatientManager from './features/patients/PatientManager';
import ScheduleManager from './features/schedule/ScheduleManager';
import ProductionCommandCenter from './features/b1-routing/ProductionCommandCenter';

const Placeholder = () => (
  <div className="flex items-center justify-center h-full min-h-[60vh] p-10">
    <div className="text-center">
      <h2 className="text-xl font-semibold text-slate-700">Tính năng đang phát triển</h2>
      <p className="text-slate-500 mt-2 text-sm">Vui lòng quay lại sau.</p>
    </div>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ERPProvider>
          <BrowserRouter>
            <Routes>
              {/* Route Đăng nhập */}
              <Route path="/login" element={<LoginPage />} />

              {/* Các Route được bảo vệ (Phải đăng nhập mới vào được) */}
              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                  
                  {/* I. BÁN HÀNG & ĐIỂM BÁN */}
                  <Route index element={<ExecutiveDashboard />} />
                  <Route path="/pos-sync-hub" element={<PosAndKitchenHub />} />
                  <Route path="/pos-mart" element={<PosTerminal />} />
                  <Route path="/pos-canteen" element={<PosTerminal />} />
                  
                  {/* II. DANH MỤC & ĐỊNH MỨC */}
                  <Route path="/products" element={<ProductManager />} />
                  <Route path="/dishes" element={<DishBOManager />} />
                  <Route path="/drinks" element={<DrinkRecipeManager />} />
                  <Route path="/menu-plan" element={<MenuOptimizationModule />} />
                  
                  {/* III. BẾP B1 & DINH DƯỠNG */}
                  <Route path="/b1-routing" element={<ProductionCommandCenter />} />
                  <Route path="/patients" element={<PatientManager />} />
                  <Route path="/clinical-meals" element={<ClinicalMealsManager />} />
                  <Route path="/waste" element={<WasteManager />} />
                  
                  {/* IV & V. QUẢN TRỊ KHO, THU MUA, NCC */}
                  <Route path="/suppliers" element={<InventoryProcurementSuite />} />
                  <Route path="/inventory" element={<InventoryProcurementSuite />} />
                  <Route path="/import" element={<InventoryProcurementSuite />} />
                  <Route path="/export" element={<ExportManager />} />
                  <Route path="/stocktake" element={<StocktakeManager />} />
                  <Route path="/expiry" element={<ExpiryWarningManager />} />
                  <Route path="/pricing" element={<PriceHistoryManager />} />
                  <Route path="/po" element={<PurchaseOrderManager />} />
                  
                  {/* VI. TÀI CHÍNH & KIỂM SOÁT */}
                  <Route path="/finance" element={<FinanceControlSuite />} />
                  <Route path="/debt" element={<DebtReconciliation />} />
                  
                  {/* VII. HỆ THỐNG & TỔ CHỨC */}
                  <Route path="/schedule" element={<ScheduleManager />} />
                  <Route path="/attendance" element={<AttendanceManager />} />
                  <Route path="/payroll" element={<PayrollManager />} />
                  <Route path="/staff" element={<StaffManager />} />
                  
                  {/* VIII. QUẢN LÝ CA & KIỂM TRA */}
                  <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
                  <Route path="/documents" element={<DocumentManager />} />

                </Route>
              </Route>
              
              {/* Nếu vào đường dẫn không tồn tại, đẩy về trang chủ */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ERPProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
````

## File: src/index.css
````css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom Scrollbar cho Sidebar */
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #334155; /* Slate 700 */
  border-radius: 4px;
}
.custom-scrollbar:hover::-webkit-scrollbar-thumb {
  background: #475569; /* Slate 600 */
}
````

## File: src/main.tsx
````typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
````

## File: .gitignore
````
# ═══════════════════════════════════════════
# BẢO MẬT - KHÔNG ĐƯỢC XÓA
# ═══════════════════════════════════════════
.env
.env.local
.env.*.local
hnm-secrets.txt
````

## File: eslint.config.js
````javascript
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
])
````

## File: git
````

````

## File: index.html
````html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>hnm-kitchenos</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
````

## File: package.json
````json
{
  "name": "hnm-kitchenos",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.118.0",
    "@tanstack/react-query": "^5.105.0",
    "clsx": "^2.1.1",
    "lucide-react": "^1.66.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-router-dom": "^7.18.5",
    "recharts": "^3.10.1",
    "sonner": "^2.0.8",
    "tailwind-merge": "^3.7.0"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@types/node": "^24.19.2",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.1.2",
    "autoprefixer": "^10.6.2",
    "eslint": "^10.13.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.7",
    "globals": "^17.13.0",
    "postcss": "^8.5.32",
    "tailwindcss": "^3.4.19",
    "typescript": "~6.0.3",
    "typescript-eslint": "^8.71.2",
    "vite": "^8.3.4"
  }
}
````

## File: postcss.config.js
````javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
````

## File: README.md
````markdown
# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
````

## File: repomix-output.xml
````xml
This file is a merged representation of the entire codebase, combined into a single document by Repomix.

<file_summary>
This section contains a summary of this file.

<purpose>
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.
</purpose>

<file_format>
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  - File path as an attribute
  - Full contents of the file
</file_format>

<usage_guidelines>
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.
</usage_guidelines>

<notes>
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)
</notes>

</file_summary>

<directory_structure>
public/
  favicon.svg
  icons.svg
src/
  assets/
    hero.png
    react.svg
    vite.svg
  components/
    ErrorBoundary.jsx
    KPICard.tsx
    Sidebar.jsx
    Sidebar.tsx
    Topbar.tsx
  features/
    attendance/
      AttendanceManager.tsx
    clinical-meals/
      ClinicalMealsManager.jsx
      ClinicalMealsPage.jsx
    dashboard/
      ExecutiveDashboard.tsx
    dishes/
      DishBOManager.jsx
    documents/
      DocumentManager.jsx
    finance/
      FinanceControlSuite.jsx
    inventory/
      InventoryProcurementSuite.jsx
      StaffManager.jsx
    menu-plan/
      MenuOptimizationModule.jsx
    payroll/
      PayrollManager.tsx
    pos/
      Floor2POSScreen.jsx
      PosTerminal.tsx
    pos-sync/
      PosAndKitchenHub.jsx
      PosSyncHub.jsx
    qa/
      InspectionAndPenalty.jsx
    reports/
      PLReport.tsx
    simulation/
      SimulationDashboard.tsx
      simulationEngine.ts
    staff/
      StaffManager.tsx
    supplier-management/
      supabaseClient.jsx
      SupplierManager.jsx
    warehouse/
      WarehouseManager.tsx
    Placeholder.jsx
  layouts/
    MainLayout.tsx
  lib/
    supabase.ts
  App.css
  App.tsx
  index.css
  main.tsx
.gitignore
eslint.config.js
git
index.html
package.json
postcss.config.js
README.md
tailwind.config.js
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
</directory_structure>

<files>
This section contains the contents of the repository's files.

<file path="public/favicon.svg">
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="46" fill="none" viewBox="0 0 48 46"><path fill="#863bff" d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" style="fill:#863bff;fill:color(display-p3 .5252 .23 1);fill-opacity:1"/><mask id="a" width="48" height="46" x="0" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M25.842 44.938c-.664.844-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.183c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.498 0-3.579-1.842-3.579H1.133c-.92 0-1.456-1.04-.92-1.787L9.91.473c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.578 1.842 3.578h11.377c.943 0 1.473 1.088.89 1.832L25.843 44.94z" style="fill:#000;fill-opacity:1"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#ede6ff" rx="5.508" ry="14.704" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -4.47 31.516)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#ede6ff" rx="10.399" ry="29.851" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -39.328 7.883)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#7e14ff" rx="5.508" ry="30.487" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -25.913 -14.639)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -32.644 -3.334)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -34.34 30.47)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#ede6ff" rx="14.072" ry="22.078" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="rotate(93.35 24.506 48.493)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx=".387" cy="8.972" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(39.51 .387 8.972)"/></g><g filter="url(#k)"><ellipse cx="47.523" cy="-6.092" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 47.523 -6.092)"/></g><g filter="url(#l)"><ellipse cx="41.412" cy="6.333" fill="#47bfff" rx="5.971" ry="9.665" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 41.412 6.333)"/></g><g filter="url(#m)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#n)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#o)"><ellipse cx="35.651" cy="29.907" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 35.651 29.907)"/></g><g filter="url(#p)"><ellipse cx="38.418" cy="32.4" fill="#47bfff" rx="5.971" ry="15.297" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 38.418 32.4)"/></g></g><defs><filter id="b" width="60.045" height="41.654" x="-19.77" y="16.149" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-54.613" y="-7.533" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-49.64" y="2.03" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-45.045" y="20.029" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-43.513" y="21.178" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="15.756" y="-17.901" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-27.636" y="-22.853" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="20.116" y="-38.415" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="24.641" y="-11.323" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="8.244" y="-2.416" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="18.713" y="10.588" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter></defs></svg>
</file>

<file path="public/icons.svg">
<svg xmlns="http://www.w3.org/2000/svg">
  <symbol id="bluesky-icon" viewBox="0 0 16 17">
    <g clip-path="url(#bluesky-clip)"><path fill="#08060d" d="M7.75 7.735c-.693-1.348-2.58-3.86-4.334-5.097-1.68-1.187-2.32-.981-2.74-.79C.188 2.065.1 2.812.1 3.251s.241 3.602.398 4.13c.52 1.744 2.367 2.333 4.07 2.145-2.495.37-4.71 1.278-1.805 4.512 3.196 3.309 4.38-.71 4.987-2.746.608 2.036 1.307 5.91 4.93 2.746 2.72-2.746.747-4.143-1.747-4.512 1.702.189 3.55-.4 4.07-2.145.156-.528.397-3.691.397-4.13s-.088-1.186-.575-1.406c-.42-.19-1.06-.395-2.741.79-1.755 1.24-3.64 3.752-4.334 5.099"/></g>
    <defs><clipPath id="bluesky-clip"><path fill="#fff" d="M.1.85h15.3v15.3H.1z"/></clipPath></defs>
  </symbol>
  <symbol id="discord-icon" viewBox="0 0 20 19">
    <path fill="#08060d" d="M16.224 3.768a14.5 14.5 0 0 0-3.67-1.153c-.158.286-.343.67-.47.976a13.5 13.5 0 0 0-4.067 0c-.128-.306-.317-.69-.476-.976A14.4 14.4 0 0 0 3.868 3.77C1.546 7.28.916 10.703 1.231 14.077a14.7 14.7 0 0 0 4.5 2.306q.545-.748.965-1.587a9.5 9.5 0 0 1-1.518-.74q.191-.14.372-.293c2.927 1.369 6.107 1.369 8.999 0q.183.152.372.294-.723.437-1.52.74.418.838.963 1.588a14.6 14.6 0 0 0 4.504-2.308c.37-3.911-.63-7.302-2.644-10.309m-9.13 8.234c-.878 0-1.599-.82-1.599-1.82 0-.998.705-1.82 1.6-1.82.894 0 1.614.82 1.599 1.82.001 1-.705 1.82-1.6 1.82m5.91 0c-.878 0-1.599-.82-1.599-1.82 0-.998.705-1.82 1.6-1.82.893 0 1.614.82 1.599 1.82 0 1-.706 1.82-1.6 1.82"/>
  </symbol>
  <symbol id="documentation-icon" viewBox="0 0 21 20">
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="m15.5 13.333 1.533 1.322c.645.555.967.833.967 1.178s-.322.623-.967 1.179L15.5 18.333m-3.333-5-1.534 1.322c-.644.555-.966.833-.966 1.178s.322.623.966 1.179l1.534 1.321"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M17.167 10.836v-4.32c0-1.41 0-2.117-.224-2.68-.359-.906-1.118-1.621-2.08-1.96-.599-.21-1.349-.21-2.848-.21-2.623 0-3.935 0-4.983.369-1.684.591-3.013 1.842-3.641 3.428C3 6.449 3 7.684 3 10.154v2.122c0 2.558 0 3.838.706 4.726q.306.383.713.671c.76.536 1.79.64 3.581.66"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M3 10a2.78 2.78 0 0 1 2.778-2.778c.555 0 1.209.097 1.748-.047.48-.129.854-.503.982-.982.145-.54.048-1.194.048-1.749a2.78 2.78 0 0 1 2.777-2.777"/>
  </symbol>
  <symbol id="github-icon" viewBox="0 0 19 19">
    <path fill="#08060d" fill-rule="evenodd" d="M9.356 1.85C5.05 1.85 1.57 5.356 1.57 9.694a7.84 7.84 0 0 0 5.324 7.44c.387.079.528-.168.528-.376 0-.182-.013-.805-.013-1.454-2.165.467-2.616-.935-2.616-.935-.349-.91-.864-1.143-.864-1.143-.71-.48.051-.48.051-.48.787.051 1.2.805 1.2.805.695 1.194 1.817.857 2.268.649.064-.507.27-.857.49-1.052-1.728-.182-3.545-.857-3.545-3.87 0-.857.31-1.558.8-2.104-.078-.195-.349-1 .077-2.078 0 0 .657-.208 2.14.805a7.5 7.5 0 0 1 1.946-.26c.657 0 1.328.092 1.946.26 1.483-1.013 2.14-.805 2.14-.805.426 1.078.155 1.883.078 2.078.502.546.799 1.247.799 2.104 0 3.013-1.818 3.675-3.558 3.87.284.247.528.714.528 1.454 0 1.052-.012 1.896-.012 2.156 0 .208.142.455.528.377a7.84 7.84 0 0 0 5.324-7.441c.013-4.338-3.48-7.844-7.773-7.844" clip-rule="evenodd"/>
  </symbol>
  <symbol id="social-icon" viewBox="0 0 20 20">
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M12.5 6.667a4.167 4.167 0 1 0-8.334 0 4.167 4.167 0 0 0 8.334 0"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M2.5 16.667a5.833 5.833 0 0 1 8.75-5.053m3.837.474.513 1.035c.07.144.257.282.414.309l.93.155c.596.1.736.536.307.965l-.723.73a.64.64 0 0 0-.152.531l.207.903c.164.715-.213.991-.84.618l-.872-.52a.63.63 0 0 0-.577 0l-.872.52c-.624.373-1.003.094-.84-.618l.207-.903a.64.64 0 0 0-.152-.532l-.723-.729c-.426-.43-.289-.864.306-.964l.93-.156a.64.64 0 0 0 .412-.31l.513-1.034c.28-.562.735-.562 1.012 0"/>
  </symbol>
  <symbol id="x-icon" viewBox="0 0 19 19">
    <path fill="#08060d" fill-rule="evenodd" d="M1.893 1.98c.052.072 1.245 1.769 2.653 3.77l2.892 4.114c.183.261.333.48.333.486s-.068.089-.152.183l-.522.593-.765.867-3.597 4.087c-.375.426-.734.834-.798.905a1 1 0 0 0-.118.148c0 .01.236.017.664.017h.663l.729-.83c.4-.457.796-.906.879-.999a692 692 0 0 0 1.794-2.038c.034-.037.301-.34.594-.675l.551-.624.345-.392a7 7 0 0 1 .34-.374c.006 0 .93 1.306 2.052 2.903l2.084 2.965.045.063h2.275c1.87 0 2.273-.003 2.266-.021-.008-.02-1.098-1.572-3.894-5.547-2.013-2.862-2.28-3.246-2.273-3.266.008-.019.282-.332 2.085-2.38l2-2.274 1.567-1.782c.022-.028-.016-.03-.65-.03h-.674l-.3.342a871 871 0 0 1-1.782 2.025c-.067.075-.405.458-.75.852a100 100 0 0 1-.803.91c-.148.172-.299.344-.99 1.127-.304.343-.32.358-.345.327-.015-.019-.904-1.282-1.976-2.808L6.365 1.85H1.8zm1.782.91 8.078 11.294c.772 1.08 1.413 1.973 1.425 1.984.016.017.241.02 1.05.017l1.03-.004-2.694-3.766L7.796 5.75 5.722 2.852l-1.039-.004-1.039-.004z" clip-rule="evenodd"/>
  </symbol>
</svg>
</file>

<file path="src/assets/react.svg">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" role="img" class="iconify iconify--logos" width="35.93" height="32" preserveAspectRatio="xMidYMid meet" viewBox="0 0 256 228"><path fill="#00D8FF" d="M210.483 73.824a171.49 171.49 0 0 0-8.24-2.597c.465-1.9.893-3.777 1.273-5.621c6.238-30.281 2.16-54.676-11.769-62.708c-13.355-7.7-35.196.329-57.254 19.526a171.23 171.23 0 0 0-6.375 5.848a155.866 155.866 0 0 0-4.241-3.917C100.759 3.829 77.587-4.822 63.673 3.233C50.33 10.957 46.379 33.89 51.995 62.588a170.974 170.974 0 0 0 1.892 8.48c-3.28.932-6.445 1.924-9.474 2.98C17.309 83.498 0 98.307 0 113.668c0 15.865 18.582 31.778 46.812 41.427a145.52 145.52 0 0 0 6.921 2.165a167.467 167.467 0 0 0-2.01 9.138c-5.354 28.2-1.173 50.591 12.134 58.266c13.744 7.926 36.812-.22 59.273-19.855a145.567 145.567 0 0 0 5.342-4.923a168.064 168.064 0 0 0 6.92 6.314c21.758 18.722 43.246 26.282 56.54 18.586c13.731-7.949 18.194-32.003 12.4-61.268a145.016 145.016 0 0 0-1.535-6.842c1.62-.48 3.21-.974 4.76-1.488c29.348-9.723 48.443-25.443 48.443-41.52c0-15.417-17.868-30.326-45.517-39.844Zm-6.365 70.984c-1.4.463-2.836.91-4.3 1.345c-3.24-10.257-7.612-21.163-12.963-32.432c5.106-11 9.31-21.767 12.459-31.957c2.619.758 5.16 1.557 7.61 2.4c23.69 8.156 38.14 20.213 38.14 29.504c0 9.896-15.606 22.743-40.946 31.14Zm-10.514 20.834c2.562 12.94 2.927 24.64 1.23 33.787c-1.524 8.219-4.59 13.698-8.382 15.893c-8.067 4.67-25.32-1.4-43.927-17.412a156.726 156.726 0 0 1-6.437-5.87c7.214-7.889 14.423-17.06 21.459-27.246c12.376-1.098 24.068-2.894 34.671-5.345a134.17 134.17 0 0 1 1.386 6.193ZM87.276 214.515c-7.882 2.783-14.16 2.863-17.955.675c-8.075-4.657-11.432-22.636-6.853-46.752a156.923 156.923 0 0 1 1.869-8.499c10.486 2.32 22.093 3.988 34.498 4.994c7.084 9.967 14.501 19.128 21.976 27.15a134.668 134.668 0 0 1-4.877 4.492c-9.933 8.682-19.886 14.842-28.658 17.94ZM50.35 144.747c-12.483-4.267-22.792-9.812-29.858-15.863c-6.35-5.437-9.555-10.836-9.555-15.216c0-9.322 13.897-21.212 37.076-29.293c2.813-.98 5.757-1.905 8.812-2.773c3.204 10.42 7.406 21.315 12.477 32.332c-5.137 11.18-9.399 22.249-12.634 32.792a134.718 134.718 0 0 1-6.318-1.979Zm12.378-84.26c-4.811-24.587-1.616-43.134 6.425-47.789c8.564-4.958 27.502 2.111 47.463 19.835a144.318 144.318 0 0 1 3.841 3.545c-7.438 7.987-14.787 17.08-21.808 26.988c-12.04 1.116-23.565 2.908-34.161 5.309a160.342 160.342 0 0 1-1.76-7.887Zm110.427 27.268a347.8 347.8 0 0 0-7.785-12.803c8.168 1.033 15.994 2.404 23.343 4.08c-2.206 7.072-4.956 14.465-8.193 22.045a381.151 381.151 0 0 0-7.365-13.322Zm-45.032-43.861c5.044 5.465 10.096 11.566 15.065 18.186a322.04 322.04 0 0 0-30.257-.006c4.974-6.559 10.069-12.652 15.192-18.18ZM82.802 87.83a323.167 323.167 0 0 0-7.227 13.238c-3.184-7.553-5.909-14.98-8.134-22.152c7.304-1.634 15.093-2.97 23.209-3.984a321.524 321.524 0 0 0-7.848 12.897Zm8.081 65.352c-8.385-.936-16.291-2.203-23.593-3.793c2.26-7.3 5.045-14.885 8.298-22.6a321.187 321.187 0 0 0 7.257 13.246c2.594 4.48 5.28 8.868 8.038 13.147Zm37.542 31.03c-5.184-5.592-10.354-11.779-15.403-18.433c4.902.192 9.899.29 14.978.29c5.218 0 10.376-.117 15.453-.343c-4.985 6.774-10.018 12.97-15.028 18.486Zm52.198-57.817c3.422 7.8 6.306 15.345 8.596 22.52c-7.422 1.694-15.436 3.058-23.88 4.071a382.417 382.417 0 0 0 7.859-13.026a347.403 347.403 0 0 0 7.425-13.565Zm-16.898 8.101a358.557 358.557 0 0 1-12.281 19.815a329.4 329.4 0 0 1-23.444.823c-7.967 0-15.716-.248-23.178-.732a310.202 310.202 0 0 1-12.513-19.846h.001a307.41 307.41 0 0 1-10.923-20.627a310.278 310.278 0 0 1 10.89-20.637l-.001.001a307.318 307.318 0 0 1 12.413-19.761c7.613-.576 15.42-.876 23.31-.876H128c7.926 0 15.743.303 23.354.883a329.357 329.357 0 0 1 12.335 19.695a358.489 358.489 0 0 1 11.036 20.54a329.472 329.472 0 0 1-11 20.722Zm22.56-122.124c8.572 4.944 11.906 24.881 6.52 51.026c-.344 1.668-.73 3.367-1.15 5.09c-10.622-2.452-22.155-4.275-34.23-5.408c-7.034-10.017-14.323-19.124-21.64-27.008a160.789 160.789 0 0 1 5.888-5.4c18.9-16.447 36.564-22.941 44.612-18.3ZM128 90.808c12.625 0 22.86 10.235 22.86 22.86s-10.235 22.86-22.86 22.86s-22.86-10.235-22.86-22.86s10.235-22.86 22.86-22.86Z"></path></svg>
</file>

<file path="src/assets/vite.svg">
<svg xmlns="http://www.w3.org/2000/svg" width="77" height="47" fill="none" aria-labelledby="vite-logo-title" viewBox="0 0 77 47"><title id="vite-logo-title">Vite</title><style>.parenthesis{fill:#000}@media (prefers-color-scheme:dark){.parenthesis{fill:#fff}}</style><path fill="#9135ff" d="M40.151 45.71c-.663.844-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.493c-.92 0-1.457-1.04-.92-1.788l7.479-10.471c1.07-1.498 0-3.578-1.842-3.578H15.443c-.92 0-1.456-1.04-.92-1.788l9.696-13.576c.213-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.472c-1.07 1.497 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.087.89 1.83L40.153 45.712z"/><mask id="a" width="48" height="47" x="14" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M40.047 45.71c-.663.843-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.389c-.92 0-1.457-1.04-.92-1.788l7.479-10.472c1.07-1.497 0-3.578-1.842-3.578H15.34c-.92 0-1.456-1.04-.92-1.788l9.696-13.575c.213-.297.556-.474.92-.474H53.93c.92 0 1.456 1.04.92 1.788L47.37 13.03c-1.07 1.498 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.088.89 1.831L40.049 45.712z"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#eee6ff" rx="5.508" ry="14.704" transform="rotate(269.814 20.96 11.29)scale(-1 1)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#eee6ff" rx="10.399" ry="29.851" transform="rotate(89.814 -16.902 -8.275)scale(1 -1)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#8900ff" rx="5.508" ry="30.487" transform="rotate(89.814 -19.197 -7.127)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#8900ff" rx="5.508" ry="30.599" transform="rotate(89.814 -25.928 4.177)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#8900ff" rx="5.508" ry="30.599" transform="rotate(89.814 -25.738 5.52)scale(1 -1)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#eee6ff" rx="14.072" ry="22.078" transform="rotate(93.35 31.245 55.578)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#8900ff" rx="3.47" ry="21.501" transform="rotate(89.009 35.419 55.202)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#8900ff" rx="3.47" ry="21.501" transform="rotate(89.009 35.419 55.202)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx="14.592" cy="9.743" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(39.51 14.592 9.743)"/></g><g filter="url(#k)"><ellipse cx="61.728" cy="-5.321" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 61.728 -5.32)"/></g><g filter="url(#l)"><ellipse cx="55.618" cy="7.104" fill="#00c2ff" rx="5.971" ry="9.665" transform="rotate(37.892 55.618 7.104)"/></g><g filter="url(#m)"><ellipse cx="12.326" cy="39.103" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 12.326 39.103)"/></g><g filter="url(#n)"><ellipse cx="12.326" cy="39.103" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 12.326 39.103)"/></g><g filter="url(#o)"><ellipse cx="49.857" cy="30.678" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 49.857 30.678)"/></g><g filter="url(#p)"><ellipse cx="52.623" cy="33.171" fill="#00c2ff" rx="5.971" ry="15.297" transform="rotate(37.892 52.623 33.17)"/></g></g><path d="M6.919 0c-9.198 13.166-9.252 33.575 0 46.789h6.215c-9.25-13.214-9.196-33.623 0-46.789zm62.424 0h-6.215c9.198 13.166 9.252 33.575 0 46.789h6.215c9.25-13.214 9.196-33.623 0-46.789" class="parenthesis"/><defs><filter id="b" width="60.045" height="41.654" x="-5.564" y="16.92" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-40.407" y="-6.762" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-35.435" y="2.801" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-30.84" y="20.8" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-29.307" y="21.949" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="29.961" y="-17.13" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="37.754" y="3.055" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="37.754" y="3.055" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-13.43" y="-22.082" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="34.321" y="-37.644" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="38.847" y="-10.552" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-15.081" y="6.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-15.081" y="6.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="22.45" y="-1.645" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="32.919" y="11.36" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter></defs></svg>
</file>

<file path="src/components/ErrorBoundary.jsx">
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-red-50 border border-red-200 rounded-2xl m-6">
          <h1 className="text-xl font-bold text-red-700 mb-2">Đã xảy ra lỗi giao diện!</h1>
          <p className="text-red-600 mb-4">Trang này đang gặp sự cố. Vui lòng thử lại hoặc bấm sang trang khác trên Menu.</p>
          <pre className="bg-white p-4 rounded border border-red-100 text-xs text-red-500 overflow-auto max-h-64">
            {this.state.error?.toString()}
          </pre>
          <button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold"
          >
            Thử tải lại trang này
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
</file>

<file path="src/components/KPICard.tsx">
import { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string;
  subValue?: string;
  icon: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  status?: 'safe' | 'warning' | 'critical';
}

export default function KPICard({ title, value, subValue, icon, status = 'safe' }: KPICardProps) {
  // Logic cảnh báo màu thông minh
  const getStatusColors = () => {
    switch (status) {
      case 'critical': return 'bg-red-50 border-red-200 text-red-600';
      case 'warning': return 'bg-amber-50 border-amber-200 text-amber-600';
      default: return 'bg-white border-slate-200 text-slate-800';
    }
  };

  const getValueColor = () => {
    switch (status) {
      case 'critical': return 'text-red-600 animate-pulse';
      case 'warning': return 'text-amber-600';
      default: return 'text-slate-900';
    }
  };

  return (
    <div className={`p-5 rounded-2xl shadow-sm border ${getStatusColors()} transition-all`}>
      <div className="flex justify-between items-start mb-2">
        <p className="text-sm font-medium opacity-80">{title}</p>
        <div className="p-2 bg-slate-100/50 rounded-lg">{icon}</div>
      </div>
      <p className={`text-3xl font-black ${getValueColor()}`}>{value}</p>
      {subValue && <p className="text-xs font-medium mt-2 opacity-70">{subValue}</p>}
    </div>
  );
}
</file>

<file path="src/components/Sidebar.jsx">
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, RefreshCw, ShoppingCart, Utensils, 
  Syringe, ChefHat, Truck, Store, ShieldAlert, FolderOpen,
  Package, Wine, CalendarDays, Activity, 
  Box, ArrowDownToLine, ArrowRightLeft, ClipboardCheck, AlertTriangle,
  Users, Tag, FileText, PieChart, TrendingUp, CreditCard, 
  Wallet, UserCog, Clock, ChevronDown, ChevronRight, ChevronLeft
} from 'lucide-react';

const menuGroups = [
  {
    groupTitle: 'I. BÁN HÀNG & ĐIỂM BÁN',
    items: [
      { id: 'dashboard', title: 'Bảng điều khiển', icon: <LayoutDashboard size={18} />, path: '/', roles: ['admin', 'manager'] },
      { id: 'pos-sync', title: 'Trung tâm Đồng bộ 8 POS', icon: <RefreshCw size={18} />, path: '/pos-sync-hub', roles: ['admin', 'manager'], badge: { text: '8/10', color: 'bg-emerald-500' } },
      { id: 'pos-mart', title: 'POS Siêu thị (T1 & T4)', icon: <ShoppingCart size={18} />, path: '/pos-mart', roles: ['admin', 'cashier'] },
      { id: 'pos-canteen', title: 'POS Ẩm thực Tầng 2', icon: <Utensils size={18} />, path: '/pos-canteen', roles: ['admin', 'cashier'] },
      { id: 'pos-t4', title: 'POS Cụm Tầng 4', icon: <Store size={18} />, path: '/pos-t4', roles: ['admin', 'cashier'] },
    ]
  },
  {
    groupTitle: 'II. DANH MỤC & ĐỊNH MỨC',
    items: [
      { id: 'products', title: 'Hàng hóa Siêu thị', icon: <Package size={18} />, path: '/products', roles: ['admin', 'warehouse'] },
      { id: 'dishes', title: 'Món ăn & BOM', icon: <ChefHat size={18} />, path: '/dishes', roles: ['admin', 'chef'] },
      { id: 'drinks', title: 'Đồ uống & Pha chế', icon: <Wine size={18} />, path: '/drinks', roles: ['admin', 'chef', 'cashier'] },
      { id: 'menu-plan', title: 'Kế hoạch Thực đơn', icon: <CalendarDays size={18} />, path: '/menu-plan', roles: ['admin', 'chef'] },
    ]
  },
  {
    groupTitle: 'III. QUẢN TRỊ BẾP HẦM B1 & DINH DƯỠNG',
    items: [
      { id: 'b1-routing', title: 'Điều phối Bếp Hầm B1', icon: <Truck size={18} />, path: '/b1-routing', roles: ['admin', 'chef'] },
      { 
        id: 'clinical-meals', title: 'Suất ăn Bệnh lý', icon: <Syringe size={18} />, path: '/clinical-meals', roles: ['admin', 'chef', 'manager'],
        badge: { text: '12', color: 'bg-red-500' } 
      },
      { id: 'waste', title: 'Giám sát Hao hụt B1', icon: <Activity size={18} />, path: '/waste', roles: ['admin', 'chef', 'manager'] },
    ]
  },
  {
    groupTitle: 'IV. QUẢN TRỊ KHO TOÀN DIỆN',
    items: [
      { id: 'inventory', title: 'Tổng quan Tồn kho', icon: <Box size={18} />, path: '/inventory', roles: ['admin', 'warehouse', 'manager'] },
      { id: 'import', title: 'Nhập Kho', icon: <ArrowDownToLine size={18} />, path: '/import', roles: ['admin', 'warehouse'] },
      { id: 'export', title: 'Xuất Kho & Điều chuyển', icon: <ArrowRightLeft size={18} />, path: '/export', roles: ['admin', 'warehouse'] },
      { id: 'stocktake', title: 'Kiểm Kê', icon: <ClipboardCheck size={18} />, path: '/stocktake', roles: ['admin', 'warehouse'] },
      { 
        id: 'expiry', title: 'Cảnh báo Hạn dùng', icon: <AlertTriangle size={18} />, path: '/expiry', roles: ['admin', 'warehouse', 'manager'],
        badge: { text: '5', color: 'bg-red-500' } 
      },
    ]
  },
  {
    groupTitle: 'V. THU MUA & NHÀ CUNG CẤP',
    items: [
      { id: 'suppliers', title: 'Nhà cung cấp', icon: <Users size={18} />, path: '/suppliers', roles: ['admin', 'accountant'] },
      { id: 'pricing', title: 'Bảng báo giá', icon: <Tag size={18} />, path: '/pricing', roles: ['admin', 'accountant'] },
      { 
        id: 'po', title: 'Đơn mua hàng', icon: <FileText size={18} />, path: '/po', roles: ['admin', 'accountant'],
        badge: { text: '3', color: 'bg-amber-500' } 
      },
    ]
  },
  {
    groupTitle: 'VI. TÀI CHÍNH & KIỂM SOÁT',
    items: [
      { id: 'finance', title: 'Tài chính & Báo cáo P&L', icon: <PieChart size={18} />, path: '/finance', roles: ['admin', 'manager', 'accountant'] },
      { id: 'debt', title: 'Đối soát Công nợ', icon: <CreditCard size={18} />, path: '/debt', roles: ['admin', 'accountant'] },
    ]
  },
  {
    groupTitle: 'VII. HỆ THỐNG & TỔ CHỨC',
    items: [
      { id: 'attendance', title: 'Máy Chấm Công', icon: <Clock size={18} />, path: '/attendance', roles: ['admin', 'manager', 'accountant'] },
      { id: 'payroll', title: 'Bảng công & Lương', icon: <Wallet size={18} />, path: '/payroll', roles: ['admin', 'accountant'] },
      { id: 'staff', title: 'Quản lý Nhân sự', icon: <UserCog size={18} />, path: '/staff', roles: ['admin', 'manager'] },
    ]
  },
  {
    groupTitle: 'VIII. QUẢN LÝ CA & KIỂM TRA',
    items: [
      { 
        id: 'qa-inspection', title: 'Nhật ký Kiểm tra & Xử phạt', icon: <ShieldAlert size={18} />, path: '/qa-inspection', roles: ['admin', 'manager'],
        badge: { text: 'Mới', color: 'bg-red-500' }
      },
      { id: 'documents', title: 'Kho Tài liệu & Biểu mẫu', icon: <FolderOpen size={18} />, path: '/documents', roles: ['admin', 'manager', 'chef'] },
    ]
  }
];

const CURRENT_USER_ROLE = 'admin'; 

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const location = useLocation();

  useEffect(() => {
    menuGroups.forEach(group => {
      if (group.items.some(item => item.path === location.pathname)) {
        setOpenGroups(prev => ({ ...prev, [group.groupTitle]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (groupTitle) => {
    if (isCollapsed) {
      setIsCollapsed(false);
      setOpenGroups(prev => ({ ...prev, [groupTitle]: true }));
      return;
    }
    setOpenGroups(prev => ({ ...prev, [groupTitle]: !prev[groupTitle] }));
  };

  return (
    <aside className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 ease-in-out min-h-screen border-r border-slate-800 relative z-40 shadow-xl ${isCollapsed ? 'w-20' : 'w-72'}`}>
      <div className={`h-16 flex items-center border-b border-slate-800 shrink-0 sticky top-0 bg-slate-900 z-10 ${isCollapsed ? 'justify-center' : 'justify-between px-4'}`}>
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <div className="bg-emerald-500 p-1.5 rounded-lg text-white"><ChefHat size={20} /></div>
            <span className="font-bold text-white text-lg tracking-wide">HNM HIS-CANTEEN</span>
          </div>
        )}
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar py-4">
        {menuGroups.map((group, gIdx) => {
          const isOpen = openGroups[group.groupTitle];
          const visibleItems = group.items.filter(item => item.roles.includes(CURRENT_USER_ROLE));
          if (visibleItems.length === 0) return null;

          return (
            <div key={gIdx} className="mb-2">
              {!isCollapsed ? (
                <button onClick={() => toggleGroup(group.groupTitle)} className="w-full flex items-center justify-between px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors">
                  <span className="text-left">{group.groupTitle}</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              ) : (
                <div className="w-full h-px bg-slate-800 my-4"></div>
              )}

              <div className={`overflow-hidden transition-all duration-300 ${(!isOpen && !isCollapsed) ? 'max-h-0' : 'max-h-[1000px]'}`}>
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <div key={item.id} className="relative group">
                      <Link to={item.path || '#'} className={`flex items-center gap-3 py-2.5 transition-all duration-150 ${isCollapsed ? 'justify-center px-0 mx-2 rounded-lg' : 'px-6 border-l-4'} ${isActive ? (isCollapsed ? 'bg-emerald-600 text-white' : 'bg-emerald-500/10 border-emerald-500 text-emerald-400') : (isCollapsed ? 'hover:bg-slate-800 hover:text-white text-slate-400' : 'border-transparent hover:bg-slate-800/50 hover:text-white text-slate-400')}`}>
                        <div className={`${isActive && !isCollapsed ? 'text-emerald-400' : ''}`}>{item.icon}</div>
                        {!isCollapsed && (
                          <div className="flex-1 flex items-center justify-between">
                            <span className="text-sm font-medium">{item.title}</span>
                            {item.badge && (
                              <span className={`text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${item.badge.color}`}>{item.badge.text}</span>
                            )}
                          </div>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
</file>

<file path="src/components/Sidebar.tsx">
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Store, Coffee, UtensilsCrossed,
  Package, ChefHat, Wine, CalendarDays,
  ClipboardList, Activity,
  Box, ArrowDownToLine, ArrowRightLeft, ClipboardCheck, AlertTriangle,
  Users, Tag, FileText,
  PieChart, TrendingUp, CreditCard, 
  Wallet, UserCog, ShieldCheck, Settings, Clock,
  ChevronDown, ChevronRight, ChevronLeft
} from 'lucide-react';

const menuGroups = [
  {
    groupTitle: 'I. BÁN HÀNG & ĐIỂM BÁN',
    items: [
      { id: 'dashboard', title: 'Bảng điều khiển', icon: <LayoutDashboard size={18} />, path: '/', roles: ['admin', 'manager', 'chef', 'cashier'] },
      { id: 'pos-retail', title: 'POS Siêu thị', icon: <Store size={18} />, path: '/pos-retail', roles: ['admin', 'cashier'] },
      { id: 'pos-canteen', title: 'POS Căng tin', icon: <Coffee size={18} />, path: '/pos-canteen', roles: ['admin', 'cashier'] },
      { id: 'distribution', title: 'Cấp phát Suất ăn', icon: <UtensilsCrossed size={18} />, path: '/distribution', roles: ['admin', 'cashier', 'chef'] },
    ]
  },
  {
    groupTitle: 'II. DANH MỤC & ĐỊNH MỨC',
    items: [
      { id: 'products', title: 'Hàng hóa Siêu thị', icon: <Package size={18} />, path: '/products', roles: ['admin', 'warehouse'] },
      { id: 'dishes', title: 'Món ăn & BOM', icon: <ChefHat size={18} />, path: '/dishes', roles: ['admin', 'chef'] },
      { id: 'drinks', title: 'Đồ uống & Pha chế', icon: <Wine size={18} />, path: '/drinks', roles: ['admin', 'chef', 'cashier'] },
      { id: 'menu-plan', title: 'Kế hoạch Thực đơn', icon: <CalendarDays size={18} />, path: '/menu-plan', roles: ['admin', 'chef'] },
    ]
  },
  {
    groupTitle: 'III. QUẢN TRỊ BẾP & LỆNH NẤU',
    items: [
      { id: 'production', title: 'Báo cơm & Lệnh nấu', icon: <ClipboardList size={18} />, path: '/production', roles: ['admin', 'chef'] },
      { id: 'monitoring', title: 'Giám sát Hao hụt', icon: <Activity size={18} />, path: '/monitoring', roles: ['admin', 'chef', 'manager'] },
    ]
  },
  {
    groupTitle: 'IV. QUẢN TRỊ KHO TOÀN DIỆN',
    items: [
      { id: 'inventory', title: 'Tổng quan Tồn kho', icon: <Box size={18} />, path: '/inventory', roles: ['admin', 'warehouse', 'manager'] },
      { id: 'import', title: 'Nhập Kho', icon: <ArrowDownToLine size={18} />, path: '/import', roles: ['admin', 'warehouse'] },
      { id: 'export', title: 'Xuất Kho & Điều chuyển', icon: <ArrowRightLeft size={18} />, path: '/export', roles: ['admin', 'warehouse'] },
      { id: 'stocktake', title: 'Kiểm Kê', icon: <ClipboardCheck size={18} />, path: '/stocktake', roles: ['admin', 'warehouse'] },
      { 
        id: 'expiry', title: 'Cảnh báo Hạn dùng', icon: <AlertTriangle size={18} />, path: '/expiry', roles: ['admin', 'warehouse', 'manager'],
        badge: { text: '5', color: 'bg-red-500' } 
      },
    ]
  },
  {
    groupTitle: 'V. THU MUA & NHÀ CUNG CẤP',
    items: [
      { id: 'suppliers', title: 'Nhà cung cấp', icon: <Users size={18} />, path: '/suppliers', roles: ['admin', 'accountant'] },
      { id: 'pricing', title: 'Bảng báo giá', icon: <Tag size={18} />, path: '/pricing', roles: ['admin', 'accountant'] },
      { 
        id: 'po', title: 'Đơn mua hàng', icon: <FileText size={18} />, path: '/po', roles: ['admin', 'accountant'],
        badge: { text: '3', color: 'bg-amber-500' } 
      },
    ]
  },
  {
    groupTitle: 'VI. TÀI CHÍNH & KIỂM SOÁT',
    items: [
      { id: 'pl-report', title: 'Báo cáo P&L', icon: <PieChart size={18} />, path: '/reports', roles: ['admin', 'manager', 'accountant'] },
      { id: 'simulation', title: 'Giả lập Food Cost', icon: <TrendingUp size={18} />, path: '/simulation', roles: ['admin', 'manager', 'accountant'] },
      { id: 'debt', title: 'Đối soát Công nợ', icon: <CreditCard size={18} />, path: '/debt', roles: ['admin', 'accountant'] },
    ]
  },
  {
    groupTitle: 'VII. HỆ THỐNG & TỔ CHỨC',
    items: [
      { id: 'attendance', title: 'Máy Chấm Công', icon: <Clock size={18} />, path: '/attendance', roles: ['admin', 'manager', 'accountant'] },
      { id: 'payroll', title: 'Bảng công & Lương', icon: <Wallet size={18} />, path: '/payroll', roles: ['admin', 'accountant'] },
      { id: 'staff', title: 'Quản lý Nhân sự', icon: <UserCog size={18} />, path: '/staff', roles: ['admin', 'manager'] },
      { id: 'rbac', title: 'Phân quyền', icon: <ShieldCheck size={18} />, path: '/rbac', roles: ['admin'] },
      { id: 'settings', title: 'Cài đặt', icon: <Settings size={18} />, path: '/settings', roles: ['admin'] },
    ]
  }
];

const CURRENT_USER_ROLE = 'admin'; 

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const location = useLocation();

  useEffect(() => {
    menuGroups.forEach(group => {
      if (group.items.some(item => item.path === location.pathname)) {
        setOpenGroups(prev => ({ ...prev, [group.groupTitle]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (groupTitle) => {
    if (isCollapsed) {
      setIsCollapsed(false);
      setOpenGroups(prev => ({ ...prev, [group.groupTitle]: true }));
      return;
    }
    setOpenGroups(prev => ({ ...prev, [group.groupTitle]: !prev[group.groupTitle] }));
  };

  return (
    <aside 
      className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 ease-in-out min-h-screen border-r border-slate-800 relative z-40 shadow-xl
        ${isCollapsed ? 'w-20' : 'w-72'}`}
    >
      {/* HEADER */}
      <div className={`h-16 flex items-center border-b border-slate-800 shrink-0 sticky top-0 bg-slate-900 z-10 ${isCollapsed ? 'justify-center' : 'justify-between px-4'}`}>
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <div className="bg-emerald-500 p-1.5 rounded-lg text-white">
              <ChefHat size={20} />
            </div>
            <span className="font-bold text-white text-lg tracking-wide">HNM KITCHENOS</span>
          </div>
        )}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)} 
          className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
        >
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* MENU TREE */}
      <div className="flex-1 overflow-y-auto custom-scrollbar py-4">
        {menuGroups.map((group, gIdx) => {
          const isOpen = openGroups[group.groupTitle];
          const visibleItems = group.items.filter(item => item.roles.includes(CURRENT_USER_ROLE));
          if (visibleItems.length === 0) return null;

          return (
            <div key={gIdx} className="mb-2">
              {!isCollapsed ? (
                <button 
                  onClick={() => toggleGroup(group.groupTitle)}
                  className="w-full flex items-center justify-between px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors"
                >
                  <span className="text-left">{group.groupTitle}</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              ) : (
                <div className="w-full h-px bg-slate-800 my-4"></div>
              )}

              <div className={`overflow-hidden transition-all duration-300 ${(!isOpen && !isCollapsed) ? 'max-h-0' : 'max-h-[1000px]'}`}>
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  
                  return (
                    <div key={item.id} className="relative group">
                      <Link
                        to={item.path || '#'}
                        className={`flex items-center gap-3 py-2.5 transition-all duration-150
                          ${isCollapsed ? 'justify-center px-0 mx-2 rounded-lg' : 'px-6 border-l-4'}
                          ${isActive 
                            ? (isCollapsed ? 'bg-emerald-600 text-white' : 'bg-emerald-500/10 border-emerald-500 text-emerald-400') 
                            : (isCollapsed ? 'hover:bg-slate-800 hover:text-white text-slate-400' : 'border-transparent hover:bg-slate-800/50 hover:text-white text-slate-400')
                          }
                        `}
                      >
                        <div className={`${isActive && !isCollapsed ? 'text-emerald-400' : ''}`}>
                          {item.icon}
                        </div>
                        
                        {!isCollapsed && (
                          <div className="flex-1 flex items-center justify-between">
                            <span className="text-sm font-medium">{item.title}</span>
                            {item.badge && (
                              <span className={`text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${item.badge.color}`}>
                                {item.badge.text}
                              </span>
                            )}
                          </div>
                        )}
                      </Link>

                      {/* FLYOUT POPOVER */}
                      {isCollapsed && (
                        <div className="absolute left-full top-0 ml-2 w-56 bg-slate-800 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 border border-slate-700">
                          <div className="px-4 py-2.5 border-b border-slate-700 text-xs font-bold text-slate-400">
                            {item.title}
                          </div>
                          <div className="p-2">
                            <p className="text-xs text-slate-300 px-2 py-1">Bấm để truy cập</p>
                            {item.badge && (
                               <div className="px-2 mt-1">
                                 <span className={`text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${item.badge.color}`}>
                                    {item.badge.text} thông báo mới
                                 </span>
                               </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      
      {/* FOOTER */}
      {!isCollapsed && (
        <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
          HNM KitchenOS v2.1
        </div>
      )}
    </aside>
  );
}
</file>

<file path="src/components/Topbar.tsx">
import { useState } from 'react';
import { Bell, Wifi, ChevronDown, UserCircle } from 'lucide-react';

export default function Topbar() {
  const [project, setProject] = useState('Tất cả cơ sở');
  const [role, setRole] = useState('Ban Giám đốc');

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10 relative">
      
      {/* Cụm bên trái: Project Switcher */}
      <div className="flex items-center gap-4">
        <div className="relative group">
          <button className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 transition">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {project}
            <ChevronDown size={16} />
          </button>
          <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            {['Tất cả cơ sở', 'Cơ sở FUNING', 'Cơ sở BDG', 'Bệnh viện Bạch Mai 2'].map((p) => (
              <button 
                key={p}
                onClick={() => setProject(p)}
                className="block w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cụm bên phải: Status, Notifications, Profile */}
      <div className="flex items-center gap-6">
        {/* Status Badge */}
        <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full text-xs font-bold border border-emerald-100">
          <Wifi size={14} />
          Trực tuyến
        </div>

        {/* Chuông thông báo */}
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
        </button>

        {/* Tài khoản & Vai trò */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
          <div className="text-right hidden md:block">
            <p className="text-sm font-bold text-slate-800">Quản trị viên</p>
            <div className="relative group cursor-pointer">
              <p className="text-xs text-blue-600 font-semibold flex items-center justify-end gap-1">
                {role} <ChevronDown size={12} />
              </p>
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                {['Ban Giám đốc', 'Kế toán trưởng', 'Thu mua', 'Bếp trưởng'].map((r) => (
                  <button 
                    key={r}
                    onClick={() => setRole(r)}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-500">
            <UserCircle size={28} />
          </div>
        </div>
      </div>
    </header>
  );
}
</file>

<file path="src/features/attendance/AttendanceManager.tsx">
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, LogIn, LogOut, CheckCircle2, UserCircle2, Sunrise, Utensils } from 'lucide-react';

export default function AttendanceManager() {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [shift, setShift] = useState('Sáng');
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Lấy ngày hôm nay theo định dạng YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    // 1. Lấy danh sách nhân viên
    const { data: userData } = await supabase.from('users').select('*').eq('status', 'ACTIVE');
    if (userData && userData.length > 0) {
      setUsers(userData);
      setSelectedUser(userData[0].user_id);
    }

    // 2. Lấy lịch sử chấm công hôm nay
    const { data: logData } = await supabase
      .from('attendance')
      .select('*, users(full_name, role_code)')
      .eq('work_date', today)
      .order('check_in_time', { ascending: false });
    
    if (logData) setTodayLogs(logData);
    setLoading(false);
  }

  // Hàm xử lý Check-in
  async function handleCheckIn() {
    if (!selectedUser) return;
    setMessage({ text: '', type: '' });

    try {
      const now = new Date();
      const { error } = await supabase.from('attendance').insert({
        user_id: selectedUser,
        work_date: today,
        shift: shift,
        check_in_time: now.toISOString(),
        status: 'PRESENT'
      });

      if (error) {
        if (error.code === '23505') throw new Error('Nhân viên này đã chấm công ca này hôm nay rồi!');
        throw error;
      }

      // Kiểm tra xem có được ăn sáng không (Trước 5h00 sáng theo giờ VN)
      const vnHour = (now.getUTCHours() + 7) % 24;
      const vnMinute = now.getUTCMinutes();
      const isEarly = vnHour < 5 || (vnHour === 5 && vnMinute === 0);

      setMessage({ 
        text: `Check-in thành công! ${isEarly ? '🌟 Được cộng 15.000đ tiền ăn sáng.' : ''}`, 
        type: 'success' 
      });
      fetchData();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  }

  // Hàm xử lý Check-out (Cập nhật giờ ra)
  async function handleCheckOut(logId: string) {
    try {
      const { error } = await supabase
        .from('attendance')
        .update({ check_out_time: new Date().toISOString() })
        .eq('id', logId);

      if (error) throw error;
      fetchData();
    } catch (err: any) {
      alert("Lỗi check-out: " + err.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Máy Chấm Công</h1>
          <p className="text-sm text-slate-500">Hôm nay: {new Date().toLocaleDateString('vi-VN')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: FORM CHECK-IN */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <UserCircle2 className="text-emerald-600" /> Chấm công vào ca
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Chọn nhân viên</label>
              <select 
                value={selectedUser} 
                onChange={e => setSelectedUser(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                {users.map(u => (
                  <option key={u.user_id} value={u.user_id}>{u.full_name} ({u.role_code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Ca làm việc</label>
              <div className="grid grid-cols-2 gap-2">
                {['Sáng', 'Trưa', 'Chiều', 'Đêm'].map(s => (
                  <button
                    key={s}
                    onClick={() => setShift(s)}
                    className={`py-2 rounded-lg text-sm font-semibold border transition ${
                      shift === s ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Ca {s}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={handleCheckIn}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md transition active:scale-95 flex items-center justify-center gap-2 mt-4"
            >
              <LogIn size={20} /> XÁC NHẬN VÀO CA
            </button>

            {message.text && (
              <div className={`p-3 rounded-lg text-sm font-medium text-center ${message.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
                {message.text}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: LỊCH SỬ CHẤM CÔNG HÔM NAY */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock className="text-blue-500" /> Lịch sử vào ca hôm nay
            </h2>
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
              {todayLogs.length} lượt
            </span>
          </div>
          
          {loading ? (
            <div className="p-10 text-center">Đang tải...</div>
          ) : todayLogs.length === 0 ? (
            <div className="p-10 text-center text-slate-400">Chưa có ai chấm công hôm nay</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 border-b">
                  <tr>
                    <th className="p-4">Nhân viên</th>
                    <th className="p-4">Ca</th>
                    <th className="p-4">Giờ vào</th>
                    <th className="p-4 text-center">Phúc lợi</th>
                    <th className="p-4 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {todayLogs.map((log) => {
                    const checkInTime = new Date(log.check_in_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    const isEarly = (new Date(log.check_in_time).getUTCHours() + 7) % 24 <= 5;
                    
                    return (
                      <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-800">{log.users?.full_name}</td>
                        <td className="p-4 font-medium">Ca {log.shift}</td>
                        <td className="p-4 text-emerald-600 font-bold">{checkInTime}</td>
                        <td className="p-4">
                          <div className="flex gap-2 justify-center">
                             <span title="1 suất cơm miễn phí (30k)" className="bg-emerald-100 text-emerald-700 p-1.5 rounded-md flex items-center gap-1 text-xs font-bold">
                               <Utensils size={14} /> Cơm
                             </span>
                             {isEarly && (
                               <span title="Ăn sáng (15k) do đi làm trước 5h" className="bg-amber-100 text-amber-700 p-1.5 rounded-md flex items-center gap-1 text-xs font-bold">
                                 <Sunrise size={14} /> Sáng
                               </span>
                             )}
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          {log.check_out_time ? (
                            <span className="text-slate-400 font-medium flex items-center justify-center gap-1 text-xs">
                              <CheckCircle2 size={14}/> Đã về ({new Date(log.check_out_time).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})})
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleCheckOut(log.id)}
                              className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 mx-auto"
                            >
                              <LogOut size={14}/> Check-out
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/features/clinical-meals/ClinicalMealsManager.jsx">
import React, { useState, useEffect, useMemo } from 'react';
import { Syringe, Activity, Soup, CheckCircle, Clock, Plus, Search, Edit2, Printer, X, Save, AlertCircle, Stethoscope, MapPin, QrCode, ClipboardList } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const DIET_TYPES = {
  BOM_XONG: { label: 'Bơm xông Xilanh', color: 'bg-red-100 text-red-700 border-red-300', icon: Syringe },
  AN_NHAT: { label: 'Muối nhạt < 1.5g', color: 'bg-amber-100 text-amber-700 border-amber-300', icon: Activity },
  CHAO_XAY: { label: 'Cháo xay mịn', color: 'bg-blue-100 text-blue-700 border-blue-300', icon: Soup },
  TIEU_DUONG: { label: 'Đái tháo đường', color: 'bg-purple-100 text-purple-700 border-purple-300', icon: Clock },
  BINH_THUONG: { label: 'Bình thường', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: CheckCircle },
};

const STATUS = {
  PENDING: { label: 'Chờ xử lý', color: 'text-slate-600 bg-slate-100' },
  PREPARING: { label: 'Đang chế biến', color: 'text-amber-600 bg-amber-100' },
  PACKAGED: { label: 'Đã đóng gói', color: 'text-blue-600 bg-blue-100' },
  DELIVERED: { label: 'Đã giao khoa', color: 'text-emerald-600 bg-emerald-100' },
};

const EMPTY_FORM = { patient_name: '', bed: '', dept: 'ICU', doctor: '', diagnosis: '', diet: 'BINH_THUONG', formula: '', details: '', time: '11:30' };
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  
  const [showLabelModal, setShowLabelModal] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchMeals = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('clinical_orders').select('*').order('created_at', { ascending: false });
    if (!error) setMeals(data);
    setLoading(false);
  };

  useEffect(() => { fetchMeals(); }, []);

  const filteredMeals = useMemo(() => {
    return meals.filter(m => {
      const matchSearch = m.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) || m.bed?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = filterDept === 'ALL' || m.dept === filterDept;
      return matchSearch && matchDept;
    });
  }, [meals, searchTerm, filterDept]);

  const handleSave = async () => {
    if (!form.patient_name || !form.bed) return alert('Nhập tên và giường!');
    if (editingId) {
      await supabase.from('clinical_orders').update(form).eq('id', editingId);
    } else {
      await supabase.from('clinical_orders').insert([form]);
    }
    setShowOrderModal(false);
    fetchMeals();
  };

  const updateStatus = async (id, status) => {
    await supabase.from('clinical_orders').update({ status }).eq('id', id);
    setMeals(prev => prev.map(m => m.id === id ? { ...m, status } : m));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Syringe className="w-7 h-7 text-rose-600" /> Quản lý Suất ăn Bệnh lý</h1>
          <p className="text-slate-500 mt-1 text-sm">Y lệnh dinh dưỡng chuyên biệt & In tem nhãn nhiệt</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowOrderModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Thêm Y lệnh</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex gap-4">
        <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none">
          <option value="ALL">Tất cả Khoa</option><option value="ICU">ICU</option><option value="Tim Mạch">Tim Mạch</option><option value="Nội Thận">Nội Thận</option>
        </select>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên, giường..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? <div className="p-10 text-center text-slate-500">Đang tải dữ liệu...</div> : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Bệnh nhân / Khoa</th>
                <th className="px-4 py-3 font-semibold">Bác sĩ / Chẩn đoán</th>
                <th className="px-4 py-3 font-semibold">Chế độ</th>
                <th className="px-4 py-3 font-semibold">Công thức</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredMeals.map(meal => {
                const diet = DIET_TYPES[meal.diet] || DIET_TYPES.BINH_THUONG;
                const DietIcon = diet.icon;
                return (
                  <tr key={meal.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{meal.patient_name}</div>
                      <div className="text-xs text-blue-600 font-semibold">{meal.dept} - G.{meal.bed}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-slate-700">{meal.doctor}</div>
                      <div className="text-slate-500 italic mt-1">{meal.diagnosis}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${diet.color}`}><DietIcon className="w-3.5 h-3.5" /> {diet.label}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-normal">
                      <div className="font-semibold text-slate-800">{meal.formula}</div>
                      <div className="text-xs text-red-600 font-medium">{meal.details}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <select value={meal.status} onChange={(e) => updateStatus(meal.id, e.target.value)} className={`px-2 py-1.5 rounded-md text-xs font-bold outline-none cursor-pointer ${STATUS[meal.status]?.color}`}>
                        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setShowLabelModal(meal)} className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold mb-2 w-full flex justify-center gap-1"><Printer className="w-3.5 h-3.5" /> In Tem</button>
                      <button onClick={() => { setForm(meal); setEditingId(meal.id); setShowOrderModal(true); }} className="text-xs font-semibold text-blue-600 hover:underline">Sửa</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* MODALS (Giữ nguyên giao diện như cũ) */}
      {showLabelModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white"><h3 className="font-bold flex items-center gap-2"><Printer className="w-5 h-5 text-emerald-400"/> Xem trước Tem</h3><button onClick={() => setShowLabelModal(null)}><X className="w-5 h-5"/></button></div>
            <div className="p-6 bg-slate-200 flex justify-center">
              <div className="bg-white w-[300px] h-[180px] shadow-lg p-2.5 flex flex-col justify-between border border-slate-300">
                <div className="border-b-2 border-black pb-1 flex justify-between items-start">
                  <div><div className="font-black text-[14px] uppercase">{showLabelModal.patient_name}</div><div className="text-[10px] font-bold">ID: {showLabelModal.id.slice(0,6)}</div></div>
                  <div className="text-[9px] font-black text-white bg-black px-1.5 py-0.5 rounded">BỆNH LÝ</div>
                </div>
                <div className="flex-1">
                  <div className="text-[11px] font-black bg-red-600 text-white px-1 py-0.5 inline-block mb-1 rounded-sm uppercase">{DIET_TYPES[showLabelModal.diet]?.label}</div>
                  <div className="text-[10px] font-bold leading-tight mt-1 line-clamp-2">{showLabelModal.formula}</div>
                </div>
                <div className="flex justify-between items-end border-t pt-1 mt-1">
                  <div><div className="text-[9px] font-bold">Vị trí: {showLabelModal.dept} - G.{showLabelModal.bed}</div><div className="text-[9px] font-bold text-red-600">Dùng trước: {showLabelModal.time}</div></div>
                  <QrCode className="w-8 h-8 text-black" />
                </div>
              </div>
            </div>
            <div className="p-4 flex gap-2"><button onClick={() => setShowLabelModal(null)} className="flex-1 py-2 border rounded-lg font-semibold">Đóng</button><button onClick={() => setShowLabelModal(null)} className="flex-[2] py-2 bg-emerald-600 text-white rounded-lg font-bold flex justify-center gap-2"><CheckCircle className="w-4 h-4"/> Xác nhận In</button></div>
          </div>
        </div>
      )}

      {showOrderModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between text-white"><h3 className="font-bold">{editingId ? 'Sửa' : 'Thêm'} Y lệnh</h3><button onClick={() => setShowOrderModal(false)}><X className="w-5 h-5"/></button></div>
            <div className="p-5 space-y-4">
               <div className="grid grid-cols-2 gap-4">
                  <input type="text" placeholder="Tên BN" className={INPUT_CLS} value={form.patient_name} onChange={e => setForm({...form, patient_name: e.target.value})} />
                  <input type="text" placeholder="Giường (VD: G.12)" className={INPUT_CLS} value={form.bed} onChange={e => setForm({...form, bed: e.target.value})} />
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <select className={INPUT_CLS} value={form.dept} onChange={e => setForm({...form, dept: e.target.value})}><option>ICU</option><option>Tim Mạch</option><option>Nội Thận</option></select>
                  <select className={INPUT_CLS} value={form.diet} onChange={e => setForm({...form, diet: e.target.value})}>{Object.entries(DIET_TYPES).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}</select>
               </div>
               <input type="text" placeholder="Bác sĩ chỉ định" className={INPUT_CLS} value={form.doctor} onChange={e => setForm({...form, doctor: e.target.value})} />
               <input type="text" placeholder="Công thức / Món ăn" className={INPUT_CLS} value={form.formula} onChange={e => setForm({...form, formula: e.target.value})} />
               <textarea placeholder="Ghi chú chi tiết cho Bếp..." className={INPUT_CLS} value={form.details} onChange={e => setForm({...form, details: e.target.value})} />
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2"><button onClick={() => setShowOrderModal(false)} className="px-4 py-2 border rounded-lg">Hủy</button><button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex gap-1"><Save className="w-4 h-4"/> Lưu</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/clinical-meals/ClinicalMealsPage.jsx">
import { useState } from 'react';
import { 
  HeartPulse, Syringe, AlertTriangle, CheckCircle2, 
  Printer, Plus, X, Search, Filter, Stethoscope 
} from 'lucide-react';

const mockPatients = [
  { 
    id: 'BN-001', name: 'Nguyễn Văn A', bed: 'Giường 12 - Khoa ICU', doctor: 'BS. Trần Văn B', 
    dietType: 'TUBE_FEEDING', dietLabel: 'Bơm xông Xilanh', 
    formula: 'Súp thịt nạc + bí đỏ xay nhuyễn lọc qua rây. Hoàn toàn không nêm muối. Nhiệt độ ấm 38 độ C.',
    instruction: '300ml nạp sẵn 5 xilanh 60ml. Bơm chậm 15 phút/cữ.', 
    time: '11:30', status: 'COOKING' 
  },
  { 
    id: 'BN-002', name: 'Lê Thị C', bed: 'Giường 05 - Tim mạch', doctor: 'BS. Phạm D', 
    dietType: 'LOW_SALT', dietLabel: 'Nhạt <1.5g muối', 
    formula: 'Cơm trắng, thịt gà luộc xé phay, canh bí đao. Gia vị nêm nhạt.',
    instruction: 'Tổng muối cả ngày <1.5g. Không dùng nước mắm.', 
    time: '11:45', status: 'DELIVERED' 
  },
  { 
    id: 'BN-003', name: 'Trần Văn E', bed: 'Giường 22 - Nội thận', doctor: 'BS. Nguyễn F', 
    dietType: 'RENAL', dietLabel: 'Kiêng Đạm/Kali', 
    formula: 'Cháo trắng loãng, thịt bò băm nhuyễn. Hạn chế rau xanh lá.',
    instruction: 'Giảm đạm < 0.6g/kg/ngày. Hạn chế Kali.', 
    time: '11:30', status: 'PENDING' 
  },
  { 
    id: 'BN-004', name: 'Hoàng Thị G', bed: 'Giường 08 - Hồi sức', doctor: 'BS. Lê H', 
    dietType: 'TUBE_FEEDING', dietLabel: 'Bơm xông Xilanh', 
    formula: 'Sữa dinh dưỡng y tế pha sẵn theo chuẩn, không qua chế biến.',
    instruction: '500ml/cữ x 3 cữ. Bơm qua ống thông dạ dày.', 
    time: '14:00', status: 'PENDING' 
  }
];

const getDietBadge = (type) => {
  switch(type) {
    case 'TUBE_FEEDING': return <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1"><Syringe size={12}/> Bơm xông Xilanh</span>;
    case 'LOW_SALT': return <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1"><AlertTriangle size={12}/> Nhạt &lt;1.5g muối</span>;
    case 'RENAL': return <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Kiêng Đạm/Kali</span>;
    default: return <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold">Chế độ khác</span>;
  }
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'PENDING': return <span className="text-amber-600 text-xs font-bold">● Chờ xác nhận</span>;
    case 'COOKING': return <span className="text-blue-600 text-xs font-bold animate-pulse">● Bếp B1 đang nấu</span>;
    case 'DELIVERED': return <span className="text-emerald-600 text-xs font-bold">● Đã giao Khoa</span>;
    default: return null;
  }
};

export default function ClinicalMealsPage() {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredPatients = activeFilter === 'ALL' 
    ? mockPatients 
    : mockPatients.filter(p => p.dietType === activeFilter);

  const tubeFeedings = mockPatients.filter(p => p.dietType === 'TUBE_FEEDING').length;
  const delivered = mockPatients.filter(p => p.status === 'DELIVERED').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <HeartPulse className="text-red-500" /> Suất ăn Bệnh lý (Clinical Nutrition)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Quản lý Y lệnh dinh dưỡng đặc thù từ Bác sĩ chuyển xuống Bếp Hầm B1</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
          <Plus size={18} /> Tạo Y lệnh mới
        </button>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng suất hôm nay</p>
          <p className="text-3xl font-black text-slate-800">24 <span className="text-sm font-medium text-slate-500">suất</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Syringe size={14}/> Ca Bơm xông Xilanh</p>
          <p className="text-3xl font-black text-red-600">{tubeFeedings} <span className="text-sm font-medium text-red-500">ca nặng</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Chế độ Muối/Đường đặc biệt</p>
          <p className="text-3xl font-black text-amber-500">8 <span className="text-sm font-medium text-slate-500">ca</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Đã bàn giao lên Khoa</p>
          <p className="text-3xl font-black text-emerald-600">{delivered} <span className="text-sm font-medium text-slate-500">/ 24</span></p>
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'ALL', label: 'Tất cả' },
          { id: 'TUBE_FEEDING', label: 'Bơm xông Xilanh' },
          { id: 'LOW_SALT', label: 'Ăn nhạt (<2g muối)' },
          { id: 'RENAL', label: 'Tiểu đường/Thận' },
        ].map(f => (
          <button 
            key={f.id} 
            onClick={() => setActiveFilter(f.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeFilter === f.id ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* BẢNG DANH SÁCH Y LỆNH */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
              <tr>
                <th className="p-4 w-48">Bệnh nhân & Giường/Khoa</th>
                <th className="p-4 w-40">Bác sĩ hướng dẫn</th>
                <th className="p-4 w-40">Loại chế độ</th>
                <th className="p-4 w-72">Công thức & Chỉ dẫn của BS cho Bếp B1</th>
                <th className="p-4 text-center">Giờ giao</th>
                <th className="p-4 text-center">Trạng thái</th>
                <th className="p-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map(p => (
                <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{p.name}</div>
                    <div className="text-xs text-blue-600 font-medium mt-0.5">{p.bed}</div>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">{p.doctor}</td>
                  <td className="p-4">{getDietBadge(p.dietType)}</td>
                  <td className="p-4 text-xs text-slate-600">
                    <p className="mb-1"><span className="font-semibold text-slate-800">Công thức:</span> {p.formula}</p>
                    <p className="text-amber-600 font-semibold bg-amber-50 p-1.5 rounded border border-amber-100">Lưu ý: {p.instruction}</p>
                  </td>
                  <td className="p-4 text-center font-bold text-slate-800">{p.time}</td>
                  <td className="p-4 text-center">{getStatusBadge(p.status)}</td>
                  <td className="p-4 text-center">
                    <button className="bg-slate-800 hover:bg-slate-900 text-white p-2 rounded-lg transition flex items-center justify-center mx-auto mb-2" title="In tem dán">
                      <Printer size={16} />
                    </button>
                    <span className="text-[10px] text-slate-500 font-semibold block">In Tem</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO Y LỆNH MỚI */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Tạo Y lệnh Dinh dưỡng mới</h2>
                <p className="text-slate-300 text-sm mt-1">Chuyển trực tiếp xuống màn hình Bếp Hầm B1</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 hover:p-1.5 rounded-lg transition"><X size={20}/></button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Tên Bệnh nhân</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Nguyễn Văn A" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khoa / Số giường</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Khoa ICU - Giường 12" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Loại chế độ ăn (Y lệnh)</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold">
                  <option>Bơm xông bằng Xilanh (Tube feeding)</option>
                  <option>Chế độ Ăn nhạt (Hạn chế muối)</option>
                  <option>Chế độ Tiểu đường / Thận (Kiêng đạm/đường)</option>
                  <option>Chế độ lỏng / Súp xay nhuyễn</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Liều muối/ngày</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: <1.5g" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Thể tích bơm (ml)</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: 250ml" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Số cữ / Ngày</label>
                  <input type="number" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: 4" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú đặc biệt của Bác sĩ / Dặn dò Bếp B1</label>
                <textarea rows="3" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Súp thịt nạc + bí đỏ xay nhuyễn lọc qua rây, không nêm muối..."></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition">Hủy</button>
              <button className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition shadow-sm">Lưu & Chuyển xuống Bếp</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/dashboard/ExecutiveDashboard.tsx">
import { useState } from 'react';
import { DollarSign, AlertTriangle, TrendingUp, Utensils, Search } from 'lucide-react';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import KPICard from '../../components/KPICard';

// Mock Data cho 2.500 suất ăn
const mockTransactions = [
  { id: 'POS-8291', time: '11:45 01/11', type: 'POS Bán lẻ', amount: 40000, status: 'Thành công' },
  { id: 'POS-8292', time: '11:46 01/11', type: 'Suất công nghiệp', amount: 40000, status: 'Thành công' },
  { id: 'POS-8293', time: '11:47 01/11', type: 'Suất công nghiệp', amount: 28000, status: 'Thành công' },
  { id: 'POS-8294', time: '11:48 01/11', type: 'POS Bán lẻ', amount: 40000, status: 'Hoàn tiền' },
  { id: 'POS-8295', time: '11:50 01/11', type: 'Suất công nghiệp', amount: 40000, status: 'Thành công' },
];

const pieData = [
  { name: 'Thịt & Hải sản', value: 50, color: '#ef4444' },
  { name: 'Rau củ quả', value: 20, color: '#10b981' },
  { name: 'Gạo & Tinh bột', value: 15, color: '#f59e0b' },
  { name: 'Gia vị & Phụ liệu', value: 10, color: '#8b5cf6' },
  { name: 'Vật tư tiêu hao', value: 5, color: '#64748b' },
];

const lineData = [
  { day: '25/10', revenue: 85000000, cost: 40000000 },
  { day: '26/10', revenue: 88000000, cost: 42000000 },
  { day: '27/10', revenue: 92000000, cost: 45000000 },
  { day: '28/10', revenue: 90000000, cost: 43000000 },
  { day: '29/10', revenue: 95000000, cost: 46000000 },
  { day: '30/10', revenue: 92592000, cost: 44623000 },
  { day: '31/10', revenue: 98000000, cost: 48000000 },
];

export default function ExecutiveDashboard() {
  const [timeFilter, setTimeFilter] = useState('Hôm nay');
  const [searchTerm, setSearchTerm] = useState('');

  // Logic xác định trạng thái cảnh báo (Mô phỏng 48.2% -> Critical)
  const foodCostPercent = 48.2;
  const getFCStatus = () => {
    if (foodCostPercent < 35) return 'safe';
    if (foodCostPercent <= 40) return 'warning';
    return 'critical';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Bộ lọc thời gian */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Tổng quan Tài chính</h1>
        <div className="bg-white border border-slate-200 rounded-lg p-1 flex shadow-sm">
          {['Hôm nay', 'Tuần này', 'Tháng này'].map(filter => (
            <button
              key={filter}
              onClick={() => setTimeFilter(filter)}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                timeFilter === filter ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard 
          title="Doanh thu" 
          value="92.592.000 đ" 
          icon={<DollarSign size={20} />} 
        />
        <KPICard 
          title="Food Cost" 
          value={`${foodCostPercent}%`} 
          subValue={`Trần an toàn: 35%`}
          icon={<AlertTriangle size={20} />} 
          status={getFCStatus()}
        />
        <KPICard 
          title="Lợi nhuận ròng" 
          value="+7.823.000 đ" 
          icon={<TrendingUp size={20} />} 
        />
        <KPICard 
          title="Suất đã phát" 
          value="2.500 suất" 
          icon={<Utensils size={20} />} 
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-4">Cơ cấu Food Cost</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                  {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(value) => `${value}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-2 text-xs">
            {pieData.map(d => (
              <span key={d.name} className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}></span> {d.name}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 lg:col-span-2">
          <h3 className="font-bold text-slate-800 mb-4">Xu hướng 7 ngày (Doanh thu vs Chi phí)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{fontSize: 12}} />
                <YAxis tickFormatter={(v) => `${v/1000000}M`} tick={{fontSize: 12}} />
                <Tooltip formatter={(value) => Number(value).toLocaleString('vi-VN') + ' đ'} />
                <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#10b981" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="cost" name="Chi phí" stroke="#ef4444" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h3 className="font-bold text-slate-800">Lịch sử Giao dịch Gần đây</h3>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Tìm mã đơn..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="p-4">Mã đơn</th>
              <th className="p-4">Thời gian</th>
              <th className="p-4">Loại giao dịch</th>
              <th className="p-4 text-right">Số tiền</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {mockTransactions.filter(t => t.id.toLowerCase().includes(searchTerm.toLowerCase())).map((t) => (
              <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4 font-bold text-blue-600">{t.id}</td>
                <td className="p-4 text-slate-600">{t.time}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${t.type === 'POS Bán lẻ' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'}`}>
                    {t.type}
                  </span>
                </td>
                <td className="p-4 text-right font-bold text-slate-800">{t.amount.toLocaleString('vi-VN')} đ</td>
                <td className="p-4 text-center">
                  <span className={`text-xs font-bold ${t.status === 'Thành công' ? 'text-emerald-600' : 'text-red-500'}`}>
                    ● {t.status}
                  </span>
                </td>
                <td className="p-4 text-center">
                  <button className="text-blue-600 hover:underline font-medium text-xs">Chi tiết</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
</file>

<file path="src/features/dishes/DishBOManager.jsx">
import React, { useState, useEffect, useMemo } from 'react';
import { ChefHat, Plus, Search, Edit2, Trash2, X, Save, Calculator, Utensils, Coffee, Soup, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const DISH_TYPES = {
  COM: { label: 'Cơm', icon: Utensils, color: 'text-orange-600 bg-orange-100' },
  PHO: { label: 'Phở', icon: Soup, color: 'text-blue-600 bg-blue-100' },
  BUN: { label: 'Bún', icon: Utensils, color: 'text-emerald-600 bg-emerald-100' },
  CHAO: { label: 'Cháo', icon: Soup, color: 'text-amber-600 bg-amber-100' },
  CAFE: { label: 'Cafe', icon: Coffee, color: 'text-rose-600 bg-rose-100' },
};

export default function DishBOManager() {
  const [dishes, setDishes] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [bomDetails, setBomDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDishModal, setShowDishModal] = useState(false);
  const [showBOMModal, setShowBOMModal] = useState(null);
  const [editingDishId, setEditingDishId] = useState(null);
  const [dishForm, setDishForm] = useState({ dish_name: '', dish_type: 'COM', selling_price: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resDishes, resIng, resBom] = await Promise.all([
        supabase.from('dishes').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*'),
        supabase.from('dish_bom_details').select('*')
      ]);
      if (resDishes.error) throw resDishes.error;
      if (resIng.error) throw resIng.error;
      if (resBom.error) throw resBom.error;
      
      setDishes(resDishes.data || []);
      setIngredients(resIng.data || []);
      setBomDetails(resBom.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredDishes = useMemo(() => {
    return dishes.filter(d => d.dish_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [dishes, searchTerm]);

  const getFoodCost = (dishId) => {
    return bomDetails.filter(b => b.dish_id === dishId).reduce((total, bom) => {
      const ing = ingredients.find(i => i.ingredient_id === bom.ingredient_id);
      return total + (ing ? (ing.standard_price * bom.quantity) : 0);
    }, 0);
  };

  // LƯU MÓN ĂN (Có bắt lỗi chi tiết)
  const handleSaveDish = async () => {
    if (!dishForm.dish_name || !dishForm.selling_price) return alert('Vui lòng nhập Tên và Giá bán!');
    
    const payload = { 
      dish_name: dishForm.dish_name,
      dish_type: dishForm.dish_type,
      selling_price: Number(dishForm.selling_price),
      status: 'ACTIVE'
    };
    
    try {
      if (editingDishId) {
        const { error } = await supabase.from('dishes').update(payload).eq('dish_id', editingDishId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dishes').insert([payload]);
        if (error) throw error;
      }
      setShowDishModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi Supabase (Không thể lưu món): " + err.message);
      console.error(err);
    }
  };

  const handleDeleteDish = async (id) => {
    if (window.confirm('Xóa món ăn này và toàn bộ định mức của nó?')) {
      try {
        const { error } = await supabase.from('dishes').delete().eq('dish_id', id);
        if (error) throw error;
        fetchData();
      } catch (err) {
        alert("Lỗi khi xóa món: " + err.message);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ChefHat className="w-7 h-7 text-blue-600" /> Quản lý Món ăn & BOM</h1>
          <p className="text-slate-500 text-sm mt-1">Thiết lập công thức & Tính giá vốn (Food Cost)</p>
        </div>
        <button onClick={() => { setDishForm({ dish_name: '', dish_type: 'COM', selling_price: '' }); setEditingDishId(null); setShowDishModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 shadow-sm">
          <Plus className="w-4 h-4" /> Thêm Món ăn
        </button>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên món ăn..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* DANH SÁCH MÓN */}
      {loading ? (
        <div className="text-center py-20 text-slate-500"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2"/> Đang tải...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDishes.map(dish => {
            const type = DISH_TYPES[dish.dish_type] || DISH_TYPES.COM;
            const Icon = type.icon;
            const foodCost = getFoodCost(dish.dish_id);
            const profit = dish.selling_price - foodCost;
            
            return (
              <div key={dish.dish_id} className="bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mb-1 ${type.color}`}><Icon className="w-3 h-3" /> {type.label}</span>
                    <h3 className="font-bold text-lg text-slate-800">{dish.dish_name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setDishForm(dish); setEditingDishId(dish.dish_id); setShowDishModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={() => handleDeleteDish(dish.dish_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-3 mb-4 text-sm space-y-1.5 border">
                  <div className="flex justify-between"><span className="text-slate-500">Giá bán:</span><span className="font-bold text-blue-600">{formatMoney(dish.selling_price)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Giá vốn:</span><span className="font-bold text-rose-600">{formatMoney(foodCost)}</span></div>
                  <div className="flex justify-between border-t pt-1 mt-1"><span className="text-slate-500 font-semibold">Lãi gộp:</span><span className={`font-bold ${profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatMoney(profit)}</span></div>
                </div>

                <button onClick={() => setShowBOMModal(dish)} className="w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-200 hover:bg-blue-100 flex justify-center gap-2 transition">
                  <Calculator className="w-4 h-4" /> Định mức BOM
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL THÊM/SỬA MÓN */}
      {showDishModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white rounded-t-xl">
              <h3 className="font-bold flex items-center gap-2"><ChefHat className="w-5 h-5 text-blue-400"/> {editingDishId ? 'Sửa Món ăn' : 'Thêm Món ăn'}</h3>
              <button onClick={() => setShowDishModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên Món ăn</label>
                <input type="text" className={INPUT_CLS} value={dishForm.dish_name} onChange={e => setDishForm({...dishForm, dish_name: e.target.value})} placeholder="VD: Cơm sườn nướng" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Loại món</label>
                  <select className={INPUT_CLS} value={dishForm.dish_type} onChange={e => setDishForm({...dishForm, dish_type: e.target.value})}>
                    {Object.entries(DISH_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input type="number" className={INPUT_CLS} value={dishForm.selling_price} onChange={e => setDishForm({...dishForm, selling_price: e.target.value})} placeholder="VD: 45000" />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 rounded-b-xl">
              <button onClick={() => setShowDishModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSaveDish} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Lưu</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BOM */}
      {showBOMModal && (
        <BOMModal dish={showBOMModal} ingredients={ingredients} bomDetails={bomDetails} getFoodCost={getFoodCost} onClose={() => setShowBOMModal(null)} onRefresh={fetchData} />
      )}
    </div>
  );
}

// ==========================================
// COMPONENT CON: BOM MODAL
// ==========================================
function BOMModal({ dish, ingredients, bomDetails, getFoodCost, onClose, onRefresh }) {
  const [bomForm, setBomForm] = useState({ ingredient_id: '', quantity: '' });
  const [isSaving, setIsSaving] = useState(false);

  // THÊM BOM (Có bắt lỗi chi tiết)
  const handleAddBOM = async () => {
    if (!bomForm.ingredient_id || !bomForm.quantity) return alert('Vui lòng chọn nguyên liệu và nhập số lượng!');
    
    setIsSaving(true);
    try {
      const existing = bomDetails.find(b => b.dish_id === dish.dish_id && b.ingredient_id === bomForm.ingredient_id);
      
      if (existing) {
        const { error } = await supabase.from('dish_bom_details').update({ quantity: existing.quantity + Number(bomForm.quantity) }).eq('bom_id', existing.bom_id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dish_bom_details').insert([{ dish_id: dish.dish_id, ingredient_id: bomForm.ingredient_id, quantity: Number(bomForm.quantity) }]);
        if (error) throw error;
      }
      
      setBomForm({ ingredient_id: '', quantity: '' });
      onRefresh();
    } catch (err) {
      alert("Lỗi Supabase (Không thể thêm BOM): " + err.message);
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // XÓA BOM (Có bắt lỗi)
  const handleDeleteBOM = async (bomId) => {
    if(!window.confirm('Xóa nguyên liệu này khỏi định mức?')) return;
    try {
      const { error } = await supabase.from('dish_bom_details').delete().eq('bom_id', bomId);
      if (error) throw error;
      onRefresh();
    } catch (err) {
      alert("Lỗi khi xóa BOM: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
          <div>
            <h3 className="font-bold flex items-center gap-2"><Calculator className="w-5 h-5 text-emerald-400"/> Định mức nguyên liệu</h3>
            <p className="text-xs text-slate-400 mt-0.5">Món: {dish.dish_name}</p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5"/></button>
        </div>
        
        <div className="p-5">
          <div className="flex gap-2 items-end mb-6 bg-slate-50 p-3 rounded-lg border">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nguyên liệu</label>
              <select className={INPUT_CLS} value={bomForm.ingredient_id} onChange={e => setBomForm({...bomForm, ingredient_id: e.target.value})}>
                <option value="">-- Chọn --</option>
                {ingredients.map(ing => <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name} ({ing.unit}) - {formatMoney(ing.standard_price)}</option>)}
              </select>
            </div>
            <div className="w-32">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số lượng</label>
              <input type="number" step="0.01" className={INPUT_CLS} value={bomForm.quantity} onChange={e => setBomForm({...bomForm, quantity: e.target.value})} placeholder="VD: 0.2" />
            </div>
            <button onClick={handleAddBOM} disabled={isSaving} className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg h-[38px] flex items-center gap-1 hover:bg-emerald-700 disabled:opacity-50">
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Plus className="w-4 h-4"/>} Thêm
            </button>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Nguyên liệu</th>
                <th className="px-3 py-2 font-semibold text-right">Đơn giá</th>
                <th className="px-3 py-2 font-semibold text-center">Định lượng</th>
                <th className="px-3 py-2 font-semibold text-right">Thành tiền</th>
                <th className="px-3 py-2 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bomDetails.filter(b => b.dish_id === dish.dish_id).map(bom => {
                const ing = ingredients.find(i => i.ingredient_id === bom.ingredient_id);
                if (!ing) return null;
                return (
                  <tr key={bom.bom_id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium">{ing.item_name}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{formatMoney(ing.standard_price)} / {ing.unit}</td>
                    <td className="px-3 py-2 text-center font-bold text-blue-600">{bom.quantity} {ing.unit}</td>
                    <td className="px-3 py-2 text-right font-bold">{formatMoney(ing.standard_price * bom.quantity)}</td>
                    <td className="px-3 py-2 text-center"><button onClick={() => handleDeleteBOM(bom.bom_id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4"/></button></td>
                  </tr>
                );
              })}
              {bomDetails.filter(b => b.dish_id === dish.dish_id).length === 0 && (
                <tr><td colSpan="5" className="text-center py-6 text-slate-400 italic">Chưa có định mức nguyên liệu.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
          <div className="font-bold text-slate-600">Tổng giá vốn (Food Cost):</div>
          <div className="text-xl font-black text-rose-600">{formatMoney(getFoodCost(dish.dish_id))}</div>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/features/documents/DocumentManager.jsx">
import { useState } from 'react';
import { UploadCloud, FileText, FileSpreadsheet, Image as ImageIcon, File, Search, Download, Trash2, Eye } from 'lucide-react';

const mockFiles = [
  { id: '1', name: 'Bieu_mau_kiem_tra_ATTP_2026.docx', type: 'doc', size: '2.4 MB', date: '01/11/2026', uploader: 'Ban Quản lý' },
  { id: '2', name: 'Bang_quy_tac_xu_phat_nhan_vien.xlsx', type: 'xls', size: '1.1 MB', date: '30/10/2026', uploader: 'Phòng Nhân sự' },
  { id: '3', name: 'So_do_nha_bep_Ham_B1.pdf', type: 'pdf', size: '5.6 MB', date: '28/10/2026', uploader: 'Kỹ thuật' },
  { id: '4', name: 'Hinh_anh_mau_luu_thuc_pham_24h.jpg', type: 'img', size: '3.2 MB', date: '25/10/2026', uploader: 'Bếp trưởng' },
  { id: '5', name: 'Hop_dong_nguyen_lieu_thang_11.pdf', type: 'pdf', size: '8.1 MB', date: '24/10/2026', uploader: 'Thu mua' },
];

const getFileIcon = (type) => {
  switch (type) {
    case 'doc': return <FileText className="text-blue-600" size={24} />;
    case 'xls': return <FileSpreadsheet className="text-emerald-600" size={24} />;
    case 'pdf': return <File className="text-red-600" size={24} />;
    case 'img': return <ImageIcon className="text-purple-600" size={24} />;
    default: return <File className="text-slate-600" size={24} />;
  }
};

export default function DocumentManager() {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Kho Tài liệu & Biểu mẫu</h1>
        <p className="text-sm text-slate-500 mt-1">Lưu trữ tập trung các file Word, Excel, PDF, Hình ảnh, Chứng từ...</p>
      </div>

      {/* VÙNG KÉO THẢ UPLOAD */}
      <div 
        className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center transition-all bg-white
          ${isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); alert('Đã nhận file! (Chức năng upload đang phát triển)'); }}
      >
        <div className="bg-emerald-100 p-4 rounded-full mb-4">
          <UploadCloud size={40} className="text-emerald-600" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Kéo thả file vào đây để tải lên</h3>
        <p className="text-slate-500 mb-6 text-sm">Hỗ trợ Word, Excel, PowerPoint, PDF, JPG, PNG, ZIP...</p>
        <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-sm transition">
          Hoặc Chọn file từ máy tính
        </button>
      </div>

      {/* DANH SÁCH TÀI LIỆU */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h2 className="font-bold text-slate-800">Tất cả Tài liệu ({mockFiles.length})</h2>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Tìm tên file..." className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 text-xs border-b">
              <tr>
                <th className="p-4">Tên Tài liệu</th>
                <th className="p-4 text-center">Dung lượng</th>
                <th className="p-4 text-center">Ngày tải lên</th>
                <th className="p-4">Người tải</th>
                <th className="p-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {mockFiles.map(file => (
                <tr key={file.id} className="border-b border-slate-100 hover:bg-slate-50 transition group">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg">{getFileIcon(file.type)}</div>
                      <span className="font-bold text-slate-700">{file.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center text-slate-500 font-medium">{file.size}</td>
                  <td className="p-4 text-center text-slate-500">{file.date}</td>
                  <td className="p-4 text-slate-600 font-medium">{file.uploader}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition">
                      <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Xem trước"><Eye size={18} /></button>
                      <button className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg" title="Tải xuống"><Download size={18} /></button>
                      <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Xóa"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/features/finance/FinanceControlSuite.jsx">
import { useState, useMemo } from 'react';
import { 
  Calculator, ChefHat, TrendingUp, DollarSign, Wallet, 
  Layers, ArrowRight, CheckCircle2, FileText, Settings, 
  RotateCcw, AlertTriangle, Lightbulb, Printer, X
} from 'lucide-react';

// ==========================================
// HÀM TIỆN ÍCH FORMAT
// ==========================================
const formatVND = (amount) => {
  if (amount === undefined || amount === null || amount === 0) return <span className="text-slate-400">—</span>;
  return <span>{Math.round(amount).toLocaleString('vi-VN')} đ</span>;
};

const formatPercent = (val) => {
  if (val === undefined || val === null) return <span>—</span>;
  return <span>{val.toFixed(1)}%</span>;
};

// ==========================================
// DỮ LIỆU CƠ SỞ (BASELINE DATA)
// ==========================================
const BASELINE_PRICES = {
  pork: 135000, // kg
  beef: 240000, // kg
  vegStarch: 25000, // kg
  gasPackaging: 1.0 // Hệ số nhân (1.0 = 100%)
};

const BASELINE_DISHES = [
  { id: 'com', name: 'Cơm (700 suất)', price: 35000, volume: 700, ep: 85, yieldRate: 0.72, qFactor: 1200, packaging: 1500, takeawayRate: 10, batchCost: 0, starchVegWeight: 250 }, // 130g gạo + 120g rau
  { id: 'pho', name: 'Phở (700 bát)', price: 40000, volume: 700, ep: 65, yieldRate: 0.68, qFactor: 1500, packaging: 1500, takeawayRate: 40, batchCost: 2450000, starchVegWeight: 180 },
  { id: 'buncha', name: 'Bún chả (400 suất)', price: 40000, volume: 400, ep: 90, yieldRate: 0.70, qFactor: 1500, packaging: 1500, takeawayRate: 10, batchCost: 0, starchVegWeight: 280 }, // 200g bún + 80g rau
  { id: 'chao', name: 'Cháo (400 cốc)', price: 25000, volume: 400, ep: 45, yieldRate: 0.80, qFactor: 1000, packaging: 1800, takeawayRate: 80, batchCost: 800000, starchVegWeight: 35 },
];

// Dữ liệu P&L các kênh khác (Không bị ảnh hưởng bởi Sliders B1)
const OTHER_CHANNELS_REVENUE = {
  cafe: 350 * 28000,
  mart: 25000000,
  vip: 200 * 45000,
  clinical: 120 * 40000
};
const OTHER_CHANNELS_COGS_RATE = {
  cafe: 0.28,
  mart: 0.76,
  vip: 0.35,
  clinical: 0.45
};

export default function FinanceControlSuite() {
  const [activeTab, setActiveTab] = useState('simulation'); // 'simulation' | 'pl'
  const [isSynced, setIsSynced] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);

  // ==========================================
  // STATE 1: GIẢ LẬP (SIMULATION)
  // ==========================================
  const [marketPrices, setMarketPrices] = useState({ ...BASELINE_PRICES });
  const [dishes, setDishes] = useState(BASELINE_DISHES.map(d => ({ ...d })));

  // ==========================================
  // TÍNH TOÁN ENGINE (CORE LOGIC)
  // ==========================================
  const simulationData = useMemo(() => {
    let totalRevenue = 0;
    let totalCogs = 0;
    
    const dishDetails = dishes.map(dish => {
      // 1. Tính chi phí thịt (AP -> EP)
      // Đạm chính: Cơm/Bún chả dùng Heo, Phở dùng Bò, Cháo dùng Heo
      const meatPrice = dish.id === 'pho' ? marketPrices.beef : marketPrices.pork;
      const apWeight = (dish.ep / dish.yieldRate) / 1000; // kg
      const meatCost = apWeight * meatPrice;

      // 2. Chi phí tinh bột & rau (Gạo, bún, phở, rau)
      const vegStarchCost = (dish.starchVegWeight / 1000) * marketPrices.vegStarch;

      // 3. Chi phí nồi cốt (Batch Cost / Volume)
      const batchCostPerUnit = dish.volume > 0 ? (dish.batchCost / dish.volume) : 0;

      // 4. Chi phí bao bì & Q-Factor
      const packagingCost = (dish.takeawayRate / 100) * dish.packaging * marketPrices.gasPackaging;
      const qFactorCost = dish.qFactor * marketPrices.gasPackaging;

      // TỔNG COST 1 SUẤT
      const unitCost = meatCost + vegStarchCost + batchCostPerUnit + packagingCost + qFactorCost;
      const fcPercent = (unitCost / dish.price) * 100;
      
      const dailyRev = dish.volume * dish.price;
      const dailyCogs = dish.volume * unitCost;

      totalRevenue += dailyRev;
      totalCogs += dailyCogs;

      return { ...dish, meatCost, vegStarchCost, batchCostPerUnit, packagingCost, qFactorCost, unitCost, fcPercent, dailyRev, dailyCogs };
    });

    return { dishDetails, totalRevenue, totalCogs, fcPercent: totalRevenue > 0 ? (totalCogs/totalRevenue)*100 : 0 };
  }, [marketPrices, dishes]);

  // Tính toán P&L (Actual vs Simulated)
  const plData = useMemo(() => {
    // --- THỰC TẾ (BASELINE) ---
    const baseB1Rev = BASELINE_DISHES.reduce((sum, d) => sum + (d.volume * d.price), 0);
    const baseB1Cogs = BASELINE_DISHES.reduce((sum, d) => {
        // Tính lại cost gốc với giá gốc
        const ap = (d.ep / d.yieldRate) / 1000;
        const meatP = d.id === 'pho' ? BASELINE_PRICES.beef : BASELINE_PRICES.pork;
        const cost = (ap * meatP) + ((d.starchVegWeight/1000)*BASELINE_PRICES.vegStarch) + (d.batchCost/d.volume) + ((d.takeawayRate/100)*d.packaging) + d.qFactor;
        return sum + (cost * d.volume);
    }, 0);

    const otherRev = Object.values(OTHER_CHANNELS_REVENUE).reduce((a, b) => a + b, 0);
    const otherCogs = (OTHER_CHANNELS_REVENUE.cafe * OTHER_CHANNELS_COGS_RATE.cafe) + 
                      (OTHER_CHANNELS_REVENUE.mart * OTHER_CHANNELS_COGS_RATE.mart) +
                      (OTHER_CHANNELS_REVENUE.vip * OTHER_CHANNELS_COGS_RATE.vip) +
                      (OTHER_CHANNELS_REVENUE.clinical * OTHER_CHANNELS_COGS_RATE.clinical);

    const actual = {
      revenue: { b1: baseB1Rev, ...OTHER_CHANNELS_REVENUE, total: baseB1Rev + otherRev },
      cogs: { b1: baseB1Cogs, cafe: OTHER_CHANNELS_REVENUE.cafe*0.28, mart: OTHER_CHANNELS_REVENUE.mart*0.76, vip: OTHER_CHANNELS_REVENUE.vip*0.35, clinical: OTHER_CHANNELS_REVENUE.clinical*0.45, total: baseB1Cogs + otherCogs },
    };
    actual.grossProfit = actual.revenue.total - actual.cogs.total;

    // --- MÔ PHỎNG (SIMULATED) ---
    const simB1Rev = simulationData.totalRevenue;
    const simB1Cogs = simulationData.totalCogs;
    
    const simulated = {
      revenue: { b1: simB1Rev, ...OTHER_CHANNELS_REVENUE, total: simB1Rev + otherRev },
      cogs: { b1: simB1Cogs, cafe: OTHER_CHANNELS_REVENUE.cafe*0.28, mart: OTHER_CHANNELS_REVENUE.mart*0.76, vip: OTHER_CHANNELS_REVENUE.vip*0.35, clinical: OTHER_CHANNELS_REVENUE.clinical*0.45, total: simB1Cogs + otherCogs },
    };
    simulated.grossProfit = simulated.revenue.total - simulated.cogs.total;

    // OPEX (Cố định hàng tháng / 30 ngày)
    const opexDaily = {
        labor: 35000000, 
        utilities: 8000000,
        qcWaste: 2000000,
        adminDep: 5000000
    };
    const totalOpex = Object.values(opexDaily).reduce((a,b)=>a+b, 0);
    
    actual.opex = { ...opexDaily, total: totalOpex };
    actual.netProfit = actual.grossProfit - actual.opex.total;

    simulated.opex = { ...opexDaily, total: totalOpex };
    simulated.netProfit = simulated.grossProfit - simulated.opex.total;

    return { actual, simulated, opexDaily };
  }, [simulationData]);


  // ==========================================
  // HANDLERS
  // ==========================================
  const applyScenario = (scenario) => {
    if (scenario === 'reset') {
      setMarketPrices({ ...BASELINE_PRICES });
      setDishes(BASELINE_DISHES.map(d => ({...d})));
      setIsSynced(false);
    } else if (scenario === 'meat_up') {
      setMarketPrices(prev => ({ ...prev, pork: 135000 * 1.15, beef: 240000 * 1.15 }));
    } else if (scenario === 'storm') {
      setMarketPrices(prev => ({ ...prev, vegStarch: 25000 * 1.3 }));
      setDishes(prev => prev.map(d => ({ ...d, volume: Math.round(d.volume * 0.85) })));
    } else if (scenario === 'optimize') {
      setDishes(prev => prev.map(d => ({ 
        ...d, 
        yieldRate: Math.min(d.yieldRate + 0.04, 0.95), // Tăng yield
        takeawayRate: Math.max(d.takeawayRate - 5, 0) // Giảm hộp
      })));
    }
  };

  const updateDish = (id, field, value) => {
    setDishes(prev => prev.map(d => d.id === id ? { ...d, [field]: Number(value) } : d));
  };

  return (
    <div className="max-w-[1400px] mx-auto pb-10 space-y-6">
      {/* HEADER & TABS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-800">Tài chính & Kiểm soát</h1>
          <p className="text-sm text-slate-500 mt-1">Mô phỏng Giá vốn Hầm B1 & Báo cáo P&L Đa tầng</p>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button 
            onClick={() => setActiveTab('simulation')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'simulation' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Calculator size={16} /> Giả lập Food Cost
          </button>
          <button 
            onClick={() => setActiveTab('pl')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'pl' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <FileText size={16} /> Báo cáo P&L
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: GIẢ LẬP FOOD COST */}
      {/* ========================================================= */}
      {activeTab === 'simulation' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* THANH KỊCH BẢN NHANH */}
          <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider mr-2"><Settings size={16} className="inline mr-1"/> Kịch bản nhanh:</span>
            <button onClick={() => applyScenario('reset')} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition flex items-center gap-1"><RotateCcw size={14}/> Đặt lại</button>
            <button onClick={() => applyScenario('meat_up')} className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-sm font-bold transition">Bão giá Thịt (+15%)</button>
            <button onClick={() => applyScenario('storm')} className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-sm font-bold transition">Mưa bão (Rau +30%, SL -15%)</button>
            <button onClick={() => applyScenario('optimize')} className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-bold transition">Tối ưu Bếp (Yield +4%)</button>
            
            <div className="flex-1"></div>
            <button onClick={() => { setIsSynced(true); setActiveTab('pl'); }} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-md transition flex items-center gap-2 text-sm">
              <ArrowRight size={16} /> Đồng bộ sang P&L
            </button>
          </div>

          {/* 4 THẺ KPI GIẢ LẬP */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Doanh thu B1 (Ngày)</p>
              <p className="text-2xl font-black text-slate-800">{formatVND(simulationData.totalRevenue)}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Tổng Giá vốn (COGS)</p>
              <p className="text-2xl font-black text-orange-600">{formatVND(simulationData.totalCogs)}</p>
            </div>
            <div className={`p-5 rounded-2xl shadow-sm border ${simulationData.fcPercent > 38 ? 'bg-red-50 border-red-200' : simulationData.fcPercent > 35 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <p className="text-xs font-bold text-slate-600 uppercase mb-2">Tỷ lệ Food Cost B1</p>
              <div className="flex items-end gap-2">
                <p className={`text-3xl font-black ${simulationData.fcPercent > 38 ? 'text-red-600' : simulationData.fcPercent > 35 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {formatPercent(simulationData.fcPercent)}
                </p>
                <p className="text-sm font-semibold text-slate-500 mb-1">/ Trần 35%</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Tác động Lợi nhuận (30 ngày)</p>
              <p className={`text-2xl font-black ${(plData.simulated.grossProfit - plData.actual.grossProfit) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {(plData.simulated.grossProfit - plData.actual.grossProfit) >= 0 ? '+' : ''}{formatVND((plData.simulated.grossProfit - plData.actual.grossProfit) * 30)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* CỘT TRÁI: THANH TRƯỢT GIÁ THỊ TRƯỜNG */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
              <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-blue-500"/> Biến động Giá Mua (AP)</h3>
              
              <div className="space-y-5">
                {[
                  { key: 'pork', label: 'Thịt lợn tươi', base: 135000, icon: '🥩' },
                  { key: 'beef', label: 'Thịt bò tươi', base: 240000, icon: '🐄' },
                  { key: 'vegStarch', label: 'Rau củ & Tinh bột', base: 25000, icon: '🥬' },
                  { key: 'gasPackaging', label: 'Gas & Bao bì (Hệ số)', base: 1, icon: '🔥', isMultiplier: true },
                ].map(item => {
                  const currentVal = marketPrices[item.key];
                  const percentChange = ((currentVal - item.base) / item.base) * 100;
                  return (
                    <div key={item.key}>
                      <div className="flex justify-between items-end mb-2">
                        <span className="text-sm font-bold text-slate-700">{item.icon} {item.label}</span>
                        <span className={`text-sm font-bold ${percentChange > 0 ? 'text-red-500' : percentChange < 0 ? 'text-emerald-500' : 'text-slate-500'}`}>
                          {percentChange > 0 ? '+' : ''}{percentChange.toFixed(0)}%
                        </span>
                      </div>
                      <input 
                        type="range" 
                        min={item.isMultiplier ? 0.5 : item.base * 0.8} 
                        max={item.isMultiplier ? 2.0 : item.base * 1.3} 
                        step={item.isMultiplier ? 0.1 : 1000}
                        value={currentVal}
                        onChange={(e) => setMarketPrices({ ...marketPrices, [item.key]: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                      <div className="text-right text-xs text-slate-500 mt-1">
                        {item.isMultiplier ? `Hệ số: ${currentVal.toFixed(1)}x` : formatVND(currentVal) + '/kg'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CỘT PHẢI: MA TRẬN 4 MÓN CHỦ LỰC */}
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              {simulationData.dishDetails.map(dish => (
                <div key={dish.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col">
                  <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                    <h4 className="font-black text-slate-800 text-lg">{dish.name}</h4>
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold">Bán: {formatVND(dish.price)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1">Sản lượng (Suất/Ngày)</label>
                      <input type="number" value={dish.volume} onChange={e => updateDish(dish.id, 'volume', e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-sm font-semibold" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1">Mang đi (%)</label>
                      <input type="number" value={dish.takeawayRate} onChange={e => updateDish(dish.id, 'takeawayRate', e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-sm font-semibold" />
                    </div>
                    <div className="col-span-2">
                      <div className="flex justify-between mb-1">
                        <label className="text-[11px] font-bold text-slate-500">Định lượng Đạm chín (EP) / Yield %</label>
                        <span className="text-xs font-bold text-blue-600">{dish.ep}g / {(dish.yieldRate*100).toFixed(0)}%</span>
                      </div>
                      <div className="flex gap-2">
                        <input type="range" min="30" max="150" value={dish.ep} onChange={e => updateDish(dish.id, 'ep', e.target.value)} className="w-1/2 accent-emerald-500" />
                        <input type="range" min="0.5" max="0.95" step="0.01" value={dish.yieldRate} onChange={e => updateDish(dish.id, 'yieldRate', e.target.value)} className="w-1/2 accent-blue-500" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 mt-auto">
                    <div className="flex justify-between text-xs mb-1 text-slate-600"><span>Thịt (AP: {((dish.ep/dish.yieldRate)/1000).toFixed(3)}kg):</span> <span>{formatVND(dish.meatCost)}</span></div>
                    <div className="flex justify-between text-xs mb-1 text-slate-600"><span>Tinh bột & Rau:</span> <span>{formatVND(dish.vegStarchCost)}</span></div>
                    {dish.batchCost > 0 && <div className="flex justify-between text-xs mb-1 text-slate-600"><span>Nồi cốt:</span> <span>{formatVND(dish.batchCostPerUnit)}</span></div>}
                    <div className="flex justify-between text-xs mb-1 text-slate-600"><span>Bao bì & Q-Factor:</span> <span>{formatVND(dish.packagingCost + dish.qFactorCost)}</span></div>
                    <div className="flex justify-between font-black text-sm pt-2 border-t border-slate-200 mt-2">
                      <span>Tổng Cost/Suất:</span> 
                      <span className={dish.fcPercent > 35 ? 'text-red-600' : 'text-emerald-600'}>
                        {formatVND(dish.unitCost)} ({dish.fcPercent.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI ADVISOR BANNER */}
          <div className="bg-gradient-to-r from-emerald-900 to-slate-900 rounded-2xl p-5 text-white flex items-start gap-4 shadow-lg">
            <div className="bg-white/20 p-2 rounded-full"><Lightbulb size={24} /></div>
            <div>
              <h4 className="font-bold text-lg text-emerald-300">Smart Chef Advisor</h4>
              <p className="text-sm text-slate-300 mt-1">
                {simulationData.fcPercent > 35 
                  ? `CẢNH BÁO: Food Cost đang ở mức ${simulationData.fcPercent.toFixed(1)}% (vượt trần 35%). Khuyên dùng: Nâng Yield sơ chế thịt lên +3% hoặc giảm 5g đạm (EP) ở món Phở để đưa FC về mức an toàn.`
                  : `TỐT: Food Cost đang ở mức an toàn (${simulationData.fcPercent.toFixed(1)}%). Có thể cân nhắc tăng thêm 5-10g đạm (EP) để cải thiện chất lượng bữa ăn.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: BÁO CÁO P&L */}
      {/* ========================================================= */}
      {activeTab === 'pl' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* HEADER ĐIỀU KHIỂN */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex gap-4 items-center">
              <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-slate-700 outline-none">
                <option>Tháng 11/2026</option>
                <option>Quý 4/2026</option>
              </select>
              <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-slate-700 outline-none">
                <option>Toàn công ty HNM</option>
                <option>Hầm B1 + Tầng 2</option>
                <option>Tầng 1 - Siêu thị</option>
              </select>
            </div>
            
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isSynced} onChange={(e) => setIsSynced(e.target.checked)} className="w-4 h-4 accent-blue-600" />
                <span className="text-sm font-bold text-slate-700">So sánh với Kịch bản</span>
              </label>
              <button onClick={() => setShowPdfModal(true)} className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
                <Printer size={16} /> Xuất PDF
              </button>
            </div>
          </div>

          {/* 4 THẺ KPI TÀI CHÍNH THÁNG */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Tổng Doanh thu (Tháng)</p>
              <p className="text-2xl font-black text-slate-800">{formatVND((isSynced ? plData.simulated.revenue.total : plData.actual.revenue.total) * 30)}</p>
              {isSynced && <p className="text-xs text-blue-600 font-bold mt-1">Kịch bản: {formatVND(plData.simulated.revenue.total * 30)}</p>}
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Tổng COGS</p>
              <p className="text-2xl font-black text-orange-600">{formatVND((isSynced ? plData.simulated.cogs.total : plData.actual.cogs.total) * 30)}</p>
              <p className="text-xs font-semibold text-slate-500 mt-1">Tỷ lệ: {formatPercent(((isSynced ? plData.simulated.cogs.total : plData.actual.cogs.total) / (isSynced ? plData.simulated.revenue.total : plData.actual.revenue.total)) * 100)}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Chi phí Vận hành (OPEX)</p>
              <p className="text-2xl font-black text-slate-800">{formatVND(plData.actual.opex.total * 30)}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-2xl shadow-sm border border-blue-200">
              <p className="text-xs font-bold text-blue-700 uppercase mb-2">Lợi nhuận Ròng</p>
              <p className={`text-2xl font-black ${(isSynced ? plData.simulated.netProfit : plData.actual.netProfit) >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                {formatVND((isSynced ? plData.simulated.netProfit : plData.actual.netProfit) * 30)}
              </p>
              <p className="text-xs font-semibold text-blue-600 mt-1">Margin: {formatPercent(((isSynced ? plData.simulated.netProfit : plData.actual.netProfit) / (isSynced ? plData.simulated.revenue.total : plData.actual.revenue.total)) * 100)}</p>
            </div>
          </div>

          {/* BẢNG P&L CHI TIẾT */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
                  <tr>
                    <th className="p-4 w-1/3">Chỉ tiêu Tài chính</th>
                    <th className="p-4 text-right">Thực tế (Actual)</th>
                    <th className="p-4 text-right">% Doanh thu</th>
                    {isSynced && <th className="p-4 text-right bg-blue-50/50 text-blue-800">Kịch bản (Sim)</th>}
                    {isSynced && <th className="p-4 text-right bg-blue-50/50 text-blue-800">Chênh lệch</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* 1. DOANH THU */}
                  <tr className="bg-slate-50 font-bold text-slate-800">
                    <td className="p-4">1. DOANH THU (Ngày)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.revenue.total)}</td>
                    <td className="p-4 text-right">100%</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.revenue.total)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-blue-600">{(plData.simulated.revenue.total - plData.actual.revenue.total) >= 0 ? '+' : ''}{formatVND(plData.simulated.revenue.total - plData.actual.revenue.total)}</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Cụm Ẩm thực B1 (Cơm/Phở/Bún/Cháo)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.revenue.b1)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent((plData.actual.revenue.b1/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.revenue.b1)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-blue-600">{(plData.simulated.revenue.b1 - plData.actual.revenue.b1) >= 0 ? '+' : ''}{formatVND(plData.simulated.revenue.b1 - plData.actual.revenue.b1)}</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Quầy Cafe (T2 & T4)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.revenue.cafe)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent((plData.actual.revenue.cafe/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.revenue.cafe)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Siêu thị (T1 & T4) + Tủ nước T2</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.revenue.mart)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent((plData.actual.revenue.mart/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.revenue.mart)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Suất ăn Bệnh lý & VIP</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.revenue.vip + plData.actual.revenue.clinical)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent(((plData.actual.revenue.vip+plData.actual.revenue.clinical)/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.revenue.vip + plData.simulated.revenue.clinical)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>

                  {/* 2. COGS */}
                  <tr className="bg-orange-50/50 font-bold text-orange-800">
                    <td className="p-4">2. GIÁ VỐN HÀNG BÁN (COGS)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.cogs.total)}</td>
                    <td className="p-4 text-right">{formatPercent((plData.actual.cogs.total/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.cogs.total)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-blue-600 font-bold">{(plData.simulated.cogs.total - plData.actual.cogs.total) >= 0 ? '+' : ''}{formatVND(plData.simulated.cogs.total - plData.actual.cogs.total)}</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Giá vốn Nguyên liệu Bếp B1</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.cogs.b1)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent((plData.actual.cogs.b1/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.cogs.b1)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-blue-600">{(plData.simulated.cogs.b1 - plData.actual.cogs.b1) >= 0 ? '+' : ''}{formatVND(plData.simulated.cogs.b1 - plData.actual.cogs.b1)}</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Giá vốn Siêu thị, Cafe, Bệnh lý</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.cogs.total - plData.actual.cogs.b1)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent(((plData.actual.cogs.total - plData.actual.cogs.b1)/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.cogs.total - plData.simulated.cogs.b1)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>

                  {/* 3. LỢI NHUẬN GỘP */}
                  <tr className="bg-blue-50 font-black text-blue-900 text-base">
                    <td className="p-4">3. LỢI NHUẬN GỘP (GROSS PROFIT)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.grossProfit)}</td>
                    <td className="p-4 text-right">{formatPercent((plData.actual.grossProfit/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-100">{formatVND(plData.simulated.grossProfit)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-100 text-blue-700">{(plData.simulated.grossProfit - plData.actual.grossProfit) >= 0 ? '+' : ''}{formatVND(plData.simulated.grossProfit - plData.actual.grossProfit)}</td>}
                  </tr>

                  {/* 4. OPEX */}
                  <tr className="bg-slate-50 font-bold text-slate-800">
                    <td className="p-4">4. CHI PHÍ VẬN HÀNH (OPEX)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.opex.total)}</td>
                    <td className="p-4 text-right">{formatPercent((plData.actual.opex.total/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.opex.total)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Lương & Phúc lợi nhân sự</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.opex.labor)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent((plData.actual.opex.labor/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.opex.labor)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Điện, Nước, Gas</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.opex.utilities)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent((plData.actual.opex.utilities/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.opex.utilities)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>
                  <tr>
                    <td className="p-4 pl-8 text-slate-600">- Kiểm soát chất lượng, Hao hụt & Khấu hao</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.opex.qcWaste + plData.actual.opex.adminDep)}</td>
                    <td className="p-4 text-right text-slate-400">{formatPercent(((plData.actual.opex.qcWaste+plData.actual.opex.adminDep)/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-blue-50/30">{formatVND(plData.simulated.opex.qcWaste + plData.simulated.opex.adminDep)}</td>}
                    {isSynced && <td className="p-4 text-right bg-blue-50/30 text-slate-400">—</td>}
                  </tr>

                  {/* 5. LỢI NHUẬN RÒNG */}
                  <tr className={`font-black text-base ${(isSynced ? plData.simulated.netProfit : plData.actual.netProfit) >= 0 ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'}`}>
                    <td className="p-4">5. LỢI NHUẬN RÒNG (NET PROFIT)</td>
                    <td className="p-4 text-right">{formatVND(plData.actual.netProfit)}</td>
                    <td className="p-4 text-right">{formatPercent((plData.actual.netProfit/plData.actual.revenue.total)*100)}</td>
                    {isSynced && <td className="p-4 text-right bg-black/5">{formatVND(plData.simulated.netProfit)}</td>}
                    {isSynced && <td className="p-4 text-right bg-black/5">{(plData.simulated.netProfit - plData.actual.netProfit) >= 0 ? '+' : ''}{formatVND(plData.simulated.netProfit - plData.actual.netProfit)}</td>}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          {/* PHÂN TÍCH HIỆU QUẢ THEO ĐIỂM BÁN */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 text-lg">Phân tích Hiệu quả theo Điểm bán</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border rounded-xl p-4">
                <h4 className="font-bold text-slate-700 mb-2 flex items-center gap-2"><Layers size={16}/> Tầng 1 - Siêu thị</h4>
                <p className="text-sm text-slate-500 mb-2">Đóng góp: ~12% Doanh thu</p>
                <div className="w-full bg-slate-100 rounded-full h-2 mb-2"><div className="bg-purple-500 h-2 rounded-full" style={{width: '12%'}}></div></div>
                <p className="text-xs text-slate-500">Biên LN gộp: 24% (FMCG)</p>
              </div>
              <div className="border rounded-xl p-4">
                <h4 className="font-bold text-slate-700 mb-2 flex items-center gap-2"><Layers size={16}/> Tầng 2 - Ẩm thực & Tủ nước</h4>
                <p className="text-sm text-slate-500 mb-2">Đóng góp: ~45% Doanh thu</p>
                <div className="w-full bg-slate-100 rounded-full h-2 mb-2"><div className="bg-emerald-500 h-2 rounded-full" style={{width: '45%'}}></div></div>
                <p className="text-xs text-slate-500">Biên LN gộp: 35% (B1 Food + Cafe)</p>
              </div>
              <div className="border rounded-xl p-4">
                <h4 className="font-bold text-slate-700 mb-2 flex items-center gap-2"><Layers size={16}/> Tầng 4 - VIP, Cafe, Chay & Bệnh lý</h4>
                <p className="text-sm text-slate-500 mb-2">Đóng góp: ~43% Doanh thu</p>
                <div className="w-full bg-slate-100 rounded-full h-2 mb-2"><div className="bg-blue-500 h-2 rounded-full" style={{width: '43%'}}></div></div>
                <p className="text-xs text-slate-500">Biên LN gộp: 42% (Giá bán cao hơn)</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL IN PDF LETTERHEAD */}
      {/* ========================================================= */}
      {showPdfModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl my-8">
            {/* TOOLBAR */}
            <div className="bg-slate-800 p-3 flex justify-between items-center text-white rounded-t-xl sticky top-0 z-10">
              <h2 className="font-bold flex items-center gap-2"><Printer size={18}/> Xem trước Bản in P&L</h2>
              <div className="flex gap-2">
                <button className="bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 rounded text-sm font-bold">In / Lưu PDF</button>
                <button onClick={() => setShowPdfModal(false)} className="bg-slate-600 hover:bg-slate-700 p-1.5 rounded"><X size={18}/></button>
              </div>
            </div>
            
            {/* NỘI DUNG A4 */}
            <div className="p-10 bg-white text-black font-serif" style={{ minHeight: '800px' }}>
              {/* HEADER LETTERHEAD */}
              <div className="flex justify-between items-start border-b-2 border-black pb-4 mb-6">
                <div>
                  <h3 className="font-bold text-lg uppercase">Công ty Cổ phần Thương mại Hoàng Nhật Minh</h3>
                  <p className="text-sm italic">Hệ thống Bếp ăn Công nghiệp & Dịch vụ Ẩm thực Bệnh viện</p>
                  <p className="text-sm mt-1">Số 279 Lương Thế Vinh, P. Trung Văn, Q. Nam Từ Liêm, TP. Hà Nội</p>
                </div>
                <div className="text-right">
                  <div className="w-16 h-16 border border-slate-300 rounded-full flex items-center justify-center bg-slate-50 font-sans text-xs text-slate-400">LOGO HNM</div>
                </div>
              </div>

              {/* QUỐC HIỆU TIÊU NGỮ */}
              <div className="text-center mb-6">
                <h3 className="font-bold text-lg">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h3>
                <h4 className="font-bold text-base mt-1">Độc lập - Tự do - Hạnh phúc</h4>
                <div className="w-24 h-0.5 bg-black mx-auto mt-2 mb-4"></div>
                <h2 className="text-2xl font-black mt-4">BÁO CÁO KẾT QUẢ KINH DOANH (P&L)</h2>
                <p className="italic text-sm mt-1">Kỳ báo cáo: Tháng 11/2026</p>
              </div>

              {/* BẢNG SỐ LIỆU TÓM TẮT */}
              <table className="w-full text-sm border-collapse border border-black mb-6">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-black p-2 text-left">Chỉ tiêu Tài chính</th>
                    <th className="border border-black p-2 text-right">Thực tế (VNĐ)</th>
                    <th className="border border-black p-2 text-right">Kịch bản (VNĐ)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-2 font-bold">Tổng Doanh thu (Toàn viện)</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.actual.revenue.total * 30).toLocaleString('vi-VN')}</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.simulated.revenue.total * 30).toLocaleString('vi-VN')}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-2 font-bold">Tổng Giá vốn (COGS)</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.actual.cogs.total * 30).toLocaleString('vi-VN')}</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.simulated.cogs.total * 30).toLocaleString('vi-VN')}</td>
                  </tr>
                  <tr className="bg-slate-50">
                    <td className="border border-black p-2 font-bold">Lợi nhuận Gộp</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.actual.grossProfit * 30).toLocaleString('vi-VN')}</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.simulated.grossProfit * 30).toLocaleString('vi-VN')}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-2 font-bold">Tổng Chi phí Vận hành (OPEX)</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.actual.opex.total * 30).toLocaleString('vi-VN')}</td>
                    <td className="border border-black p-2 text-right">{Math.round(plData.simulated.opex.total * 30).toLocaleString('vi-VN')}</td>
                  </tr>
                  <tr className="bg-slate-200">
                    <td className="border border-black p-2 font-black">LỢI NHUẬN RÒNG</td>
                    <td className="border border-black p-2 text-right font-black">{Math.round(plData.actual.netProfit * 30).toLocaleString('vi-VN')}</td>
                    <td className="border border-black p-2 text-right font-black">{Math.round(plData.simulated.netProfit * 30).toLocaleString('vi-VN')}</td>
                  </tr>
                </tbody>
              </table>

              {/* CHỮ KÝ */}
              <div className="grid grid-cols-3 gap-4 text-center mt-12 pt-8">
                <div>
                  <p className="font-bold">Người lập biểu</p>
                  <p className="italic text-xs mb-16">(Ký, họ tên)</p>
                </div>
                <div>
                  <p className="font-bold">Kế toán trưởng</p>
                  <p className="italic text-xs mb-16">(Ký, họ tên)</p>
                </div>
                <div>
                  <p className="font-bold">Ban Giám đốc</p>
                  <p className="italic text-xs mb-16">(Ký, đóng dấu)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/inventory/InventoryProcurementSuite.jsx">
import React, { useState, useEffect, useMemo } from 'react';
import { Box, Truck, ShieldCheck, AlertTriangle, Search, Plus, CheckCircle, FileText, Scale, TrendingUp, X, PackageX, RefreshCw, MapPin, ClipboardList, Calculator } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};
const getDaysLeft = (expiryStr) => Math.ceil((new Date(expiryStr) - new Date()) / (1000 * 60 * 60 * 24));

export default function InventoryProcurementSuite() {
  const [activeTab, setActiveTab] = useState('PROCUREMENT');
  const [loading, setLoading] = useState(true);
  
  const [pos, setPos] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showInspectModal, setShowInspectModal] = useState(null);
  const [isCreatePOOpen, setIsCreatePOOpen] = useState(false);
  const [newPO, setNewPO] = useState({ supplier_id: '', id: '' });

  const fetchData = async () => {
    setLoading(true);
    const [resPos, resInv, resSup] = await Promise.all([
      supabase.from('purchase_orders').select('*'),
      supabase.from('inventory_batches').select('*'),
      supabase.from('suppliers').select('*')
    ]);
    if (!resPos.error) setPos(resPos.data);
    if (!resInv.error) setInventory(resInv.data);
    if (!resSup.error) setSuppliers(resSup.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  // Tạo PO mới
  const handleCreatePO = async () => {
    if (!newPO.supplier_id || !newPO.id) return alert('Nhập mã PO và chọn NCC');
    await supabase.from('purchase_orders').insert([{ id: newPO.id, supplier_id: newPO.supplier_id, status: 'PENDING_RECEIPT', total_amount: 0 }]);
    setIsCreatePOOpen(false);
    fetchData();
  };

  // Cập nhật trạng thái PO (Kiểm định xong -> COMPLETED)
  const handleInspect = async () => {
    await supabase.from('purchase_orders').update({ status: 'COMPLETED' }).eq('id', showInspectModal.id);
    setShowInspectModal(null);
    fetchData();
  };

  const kpis = useMemo(() => {
    const pendingValue = pos.filter(p => p.status === 'PENDING_RECEIPT').length; // Số lượng PO chờ
    const totalInvValue = inventory.reduce((sum, item) => sum + (item.qty * item.cost), 0);
    const danger = inventory.filter(i => getDaysLeft(i.expiry_date) <= 3).length;
    return { pendingValue, totalInvValue, danger };
  }, [pos, inventory]);

  // Render functions... (Tương tự các tab cũ nhưng map data từ state)
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* KPI Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">PO chờ kiểm định</span>
           <div className="text-2xl font-bold text-slate-800">{kpis.pendingValue} <span className="text-sm font-normal">đơn</span></div>
        </div>
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">Giá trị tồn kho</span>
           <div className="text-xl font-bold text-blue-600">{formatMoney(kpis.totalInvValue)}</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm">
           <span className="text-xs font-bold text-red-600 uppercase">Hàng cận Date</span>
           <div className="text-2xl font-bold text-red-700">{kpis.danger} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-300 mb-6 space-x-1">
        {['PROCUREMENT', 'INSPECTION', 'INVENTORY'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-3 text-sm font-bold border-b-2 transition ${activeTab === t ? 'border-blue-600 text-blue-600 bg-blue-50' : 'text-slate-500 hover:bg-slate-100'}`}>
            {t === 'PROCUREMENT' ? 'Thu mua & Báo giá' : t === 'INSPECTION' ? 'Kiểm định Cổng B1' : 'Tồn kho & Cận Date'}
          </button>
        ))}
      </div>

      {/* TAB 1 & 2: PO List */}
      {activeTab !== 'INVENTORY' && (
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <div className="flex justify-between mb-4">
            <h3 className="font-bold text-lg text-slate-800">Danh sách Đơn hàng (PO)</h3>
            <button onClick={() => setIsCreatePOOpen(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold flex gap-1"><Plus className="w-4 h-4"/> Tạo PO</button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b"><tr><th className="p-3">Mã PO</th><th className="p-3">NCC</th><th className="p-3 text-center">Trạng thái</th><th className="p-3 text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y">
              {pos.map(p => {
                const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800">{p.id}</td>
                    <td className="p-3 text-slate-600">{sup?.supplier_name || 'Không xác định'}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${p.status === 'PENDING_RECEIPT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{p.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      {p.status === 'PENDING_RECEIPT' && activeTab === 'INSPECTION' && (
                        <button onClick={() => setShowInspectModal(p)} className="px-3 py-1 bg-emerald-100 text-emerald-700 font-bold rounded text-xs flex gap-1 ml-auto"><Scale className="w-3 h-3"/> Cân & Kiểm định</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: INVENTORY (Tồn kho) */}
      {activeTab === 'INVENTORY' && (
        <div className="bg-white rounded-xl border shadow-sm p-4 overflow-x-auto">
           <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b"><tr><th className="p-3">Mặt hàng</th><th className="p-3">Kho</th><th className="p-3 text-right">Tồn</th><th className="p-3">Hạn sử dụng</th></tr></thead>
            <tbody className="divide-y">
              {inventory.map(i => {
                 const daysLeft = getDaysLeft(i.expiry_date);
                 return (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="p-3"><div className="font-bold">{i.name}</div><div className="text-xs font-mono">{i.batch_code}</div></td>
                    <td className="p-3"><span className="px-2 py-1 bg-slate-100 rounded text-xs font-bold">{i.warehouse}</span></td>
                    <td className="p-3 text-right font-bold">{i.qty} {i.unit}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded border text-xs font-bold ${daysLeft <= 3 ? 'bg-red-50 text-red-600' : daysLeft <= 7 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {formatDate(i.expiry_date)} ({daysLeft} ngày)
                      </span>
                    </td>
                  </tr>
                 )
              })}
            </tbody>
           </table>
        </div>
      )}

      {/* MODALS */}
      {showInspectModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="font-bold mb-4 text-lg">Kiểm định: {showInspectModal.id}</h3>
            <input type="number" placeholder="Cân thực tế (kg)" className="w-full border p-2 rounded mb-3" />
            <textarea placeholder="Lỗi hỏng, héo úa..." className="w-full border p-2 rounded mb-4" rows="2"></textarea>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowInspectModal(null)} className="px-4 py-2 border rounded font-bold">Hủy</button>
              <button onClick={handleInspect} className="px-4 py-2 bg-emerald-600 text-white rounded font-bold">Nhập Kho</button>
            </div>
          </div>
        </div>
      )}

      {isCreatePOOpen && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="font-bold mb-4 text-lg">Tạo Đơn PO Mới</h3>
            <input type="text" placeholder="Mã PO (VD: PO-231105)" value={newPO.id} onChange={e => setNewPO({...newPO, id: e.target.value})} className="w-full border p-2 rounded mb-3" />
            <select value={newPO.supplier_id} onChange={e => setNewPO({...newPO, supplier_id: e.target.value})} className="w-full border p-2 rounded mb-4">
              <option value="">-- Chọn NCC --</option>
              {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsCreatePOOpen(false)} className="px-4 py-2 border rounded font-bold">Hủy</button>
              <button onClick={handleCreatePO} className="px-4 py-2 bg-blue-600 text-white rounded font-bold">Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/inventory/StaffManager.jsx">
import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Search, Edit2, Trash2, X, Save, ShieldCheck, Phone, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const ROLES = {
  ADMIN: { label: 'Quản trị viên', color: 'bg-rose-100 text-rose-700' },
  CASHIER: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  CHEF: { label: 'Đầu bếp', color: 'bg-amber-100 text-amber-700' },
  WAREHOUSE: { label: 'Thủ kho', color: 'bg-emerald-100 text-emerald-700' },
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function StaffManager() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ full_name: '', role_code: 'CASHIER', phone: '', status: 'ACTIVE' });

  const fetchStaff = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (!error) setStaff(data);
    setLoading(false);
  };

  useEffect(() => { fetchStaff(); }, []);

  const filteredStaff = staff.filter(s => s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.phone?.includes(searchTerm));

  const handleSave = async () => {
    if (!form.full_name) return alert('Nhập tên nhân viên!');
    if (editingId) {
      await supabase.from('users').update(form).eq('user_id', editingId);
    } else {
      await supabase.from('users').insert([form]);
    }
    setShowModal(false);
    fetchStaff();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Xóa nhân sự này?')) {
      await supabase.from('users').delete().eq('user_id', id);
      fetchStaff();
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await supabase.from('users').update({ status: newStatus }).eq('user_id', user.user_id);
    setStaff(prev => prev.map(s => s.user_id === user.user_id ? { ...s, status: newStatus } : s));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Users className="w-7 h-7 text-blue-600" /> Quản lý Nhân sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Phân quyền truy cập hệ thống HNM KitchenOS</p>
        </div>
        <button onClick={() => { setForm({ full_name: '', role_code: 'CASHIER', phone: '', status: 'ACTIVE' }); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><UserPlus className="w-4 h-4" /> Thêm Nhân sự</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên hoặc SĐT..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-slate-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Họ và Tên</th>
              <th className="px-4 py-3 font-semibold">Vai trò</th>
              <th className="px-4 py-3 font-semibold">Số điện thoại</th>
              <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan="5" className="p-8 text-center text-slate-500">Đang tải...</td></tr> : 
             filteredStaff.map(user => (
              <tr key={user.user_id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-bold text-slate-800">{user.full_name}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${ROLES[user.role_code]?.color || 'bg-slate-100'}`}>
                    <ShieldCheck className="w-3.5 h-3.5" /> {ROLES[user.role_code]?.label || user.role_code}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600"><div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400"/> {user.phone || 'Chưa cập nhật'}</div></td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => toggleStatus(user)} className={`text-xs px-2.5 py-1 rounded-full font-bold transition ${user.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {user.status === 'ACTIVE' ? '● Hoạt động' : '○ Đã khóa'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setForm(user); setEditingId(user.user_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                  <button onClick={() => handleDelete(user.user_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
              <h3 className="font-bold flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Nhân sự' : 'Thêm Nhân sự'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên</label>
                <input type="text" className={INPUT_CLS} value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Vai trò / Phân quyền</label>
                <select className={INPUT_CLS} value={form.role_code} onChange={e => setForm({...form, role_code: e.target.value})}>
                  {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                <input type="text" className={INPUT_CLS} value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="VD: 0905.123.456" />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/menu-plan/MenuOptimizationModule.jsx">
import React, { useState, useMemo } from 'react';
import {
  Calculator, TrendingDown, AlertTriangle, CheckCircle,
  Sparkles, Info, X, ChefHat, Scale, Printer, Clock,
  PackageOpen, Truck, Users, Dices, RefreshCw
} from 'lucide-react';

// ==========================================
// 1. DỮ LIỆU MẪU & HELPERS
// ==========================================
const MAX_COST = 20000; // Ngân sách tối đa: 50% của 40.000đ

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatCalo = (val) => Math.round(val || 0) + ' kcal';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 });

const INGREDIENTS = {
  thit_nac: { name: 'Thịt nạc vai', raw: 50, yieldRate: 0.05, price: 105000, calo100: 175, unit: 'kg', packaging: 10 },
  thit_ba_chi: { name: 'Thịt ba chỉ', raw: 40, yieldRate: 0.1, price: 120000, calo100: 260, unit: 'kg', packaging: 10 },
  bo: { name: 'Thịt bò', raw: 40, yieldRate: 0.0, price: 260000, calo100: 118, unit: 'kg', packaging: 5 },
  ga: { name: 'Thịt gà', raw: 60, yieldRate: 0.2, price: 75000, calo100: 199, unit: 'kg', packaging: 10 },
  tom: { name: 'Tôm thẻ', raw: 40, yieldRate: 0.45, price: 170000, calo100: 82, unit: 'kg', packaging: 2 },
  ca: { name: 'Cá basa', raw: 70, yieldRate: 0.0, price: 60000, calo100: 124, unit: 'kg', packaging: 5 },
  dau_phu: { name: 'Đậu phụ', raw: 80, yieldRate: 0.0, price: 30000, calo100: 95, unit: 'kg', packaging: 5 },
  trung: { name: 'Trứng gà', raw: 50, yieldRate: 0.12, price: 55000, calo100: 166, unit: 'quả', packaging: 30 },
  rau: { name: 'Rau củ các loại', raw: 150, yieldRate: 0.2, price: 20000, calo100: 25, unit: 'kg', packaging: 5 },
  gao: { name: 'Gạo tẻ', raw: 115, yieldRate: 0.0, price: 17000, calo100: 344, unit: 'kg', packaging: 25 },
  canh: { name: 'Rau nấu canh', raw: 150, yieldRate: 0.2, price: 15000, calo100: 15, unit: 'kg', packaging: 5 },
  gia_vi: { name: 'Gia vị tổng hợp', raw: 10, yieldRate: 0.0, price: 40000, calo100: 0, unit: 'kg', packaging: 1 },
};

const MENU_CATALOG = {
  MAIN: {
    M01: { name: 'Thịt nạc vai luộc', type: 'CHEAP', ing: 'thit_nac' },
    M02: { name: 'Gà om nấm', type: 'CHEAP', ing: 'ga' },
    M03: { name: 'Thịt ba chỉ luộc', type: 'CHEAP', ing: 'thit_ba_chi' },
    M04: { name: 'Bò xào cần tỏi', type: 'EXPENSIVE', ing: 'bo' },
    M05: { name: 'Cá basa kho tiêu', type: 'CHEAP', ing: 'ca' },
    M06: { name: 'Tôm rang thịt', type: 'EXPENSIVE', ing: 'tom' },
  },
  SIDE: { P01: { name: 'Đậu phụ sốt cà chua', ing: 'dau_phu' }, P02: { name: 'Trứng gà ốp', ing: 'trung' } },
  VEG: { V01: { name: 'Rau muống luộc', ing: 'rau' }, V02: { name: 'Bắp cải luộc', ing: 'rau' }, V03: { name: 'Su su xào', ing: 'rau' } },
  SOUP: { S01: { name: 'Canh rau ngót', ing: 'canh' }, S02: { name: 'Canh bí xanh', ing: 'canh' } },
  RICE: { R01: { name: 'Cơm trắng', ing: 'gao' } }
};

const calcDishStats = (dishId) => {
  let dish = null;
  for (const cat in MENU_CATALOG) if (MENU_CATALOG[cat][dishId]) { dish = MENU_CATALOG[cat][dishId]; break; }
  if (!dish) return { cost: 0, calo: 0, rawWeight: 0, ingKey: null };
  const ing = INGREDIENTS[dish.ing];
  const actualRawWeight = ing.raw / (1 - ing.yieldRate);
  const cost = (actualRawWeight / 1000) * ing.price;
  const calo = (ing.raw / 100) * ing.calo100;
  return { cost, calo, rawWeight: actualRawWeight, ingKey: dish.ing };
};

const calcMealMatrix = (dishes) => {
  const mains = dishes.slice(0, 2).map(id => calcDishStats(id));
  const side = calcDishStats(dishes[2]);
  const veg = calcDishStats(dishes[3]);
  const soup = calcDishStats(dishes[4]);
  const rice = calcDishStats(dishes[5]);

  const fixedCost = side.cost + veg.cost + soup.cost + rice.cost;
  const fixedCalo = side.calo + veg.calo + soup.calo + rice.calo;
  const mainCosts = mains.map(m => m.cost).sort((a, b) => a - b);
  
  const avgCost = fixedCost + mains.reduce((s, m) => s + m.cost, 0); 
  const avgCalo = fixedCalo + mains.reduce((s, m) => s + m.calo, 0);
  const minCost = fixedCost + (mainCosts[0] || 0) + (mainCosts[1] || 0); 
  const maxCost = fixedCost + (mainCosts[mainCosts.length - 1] || 0) + (mainCosts[mainCosts.length - 2] || 0); 

  return { minCost, avgCost, maxCost, avgCalo, foodCostRatio: (avgCost / 40000) * 100 };
};

const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

const generateInitialData = () => {
  const menu = [];
  DAYS.forEach((day, idx) => {
    menu.push({
      id: `${day}-TRUA`, day, shift: 'Trưa',
      dishes: idx === 3 ? ['M04', 'M05', 'P02', 'V02', 'S01', 'R01'] : ['M03', 'M05', 'P01', 'V03', 'S02', 'R01']
    });
    menu.push({
      id: `${day}-CHIEU`, day, shift: 'Chiều',
      dishes: idx === 1 ? ['M01', 'M06', 'P02', 'V01', 'S02', 'R01'] : ['M02', 'M05', 'P02', 'V02', 'S01', 'R01']
    });
  });
  return menu;
};

export default function MenuOptimizationModule() {
  const [menuData, setMenuData] = useState(generateInitialData);
  const [detailModal, setDetailModal] = useState(null);
  const [showPrintMenuModal, setShowPrintMenuModal] = useState(false);
  
  const [toast, setToast] = useState(null);

  const [showSupplyModal, setShowSupplyModal] = useState(false);
  const [supplyParams, setSupplyParams] = useState({
    date: new Date().toISOString().split('T')[0],
    lunchQty: 1000,
    dinnerQty: 800
  });

  const [showRandomModal, setShowRandomModal] = useState(false);
  const [randomCombos, setRandomCombos] = useState([]);

  const kpis = useMemo(() => {
    let totalCost = 0, totalCalo = 0, overBudget = 0;
    menuData.forEach(m => {
      const stats = calcMealMatrix(m.dishes);
      totalCost += stats.avgCost; totalCalo += stats.avgCalo;
      if (stats.avgCost > MAX_COST) overBudget++;
    });
    return { avgCost: totalCost / menuData.length, avgCalo: totalCalo / menuData.length, overBudget, standard: menuData.length - overBudget };
  }, [menuData]);

  const runAIOptimization = () => {
    try {
      let replacedCount = 0; let costSaved = 0;
      const oldAvgCost = kpis.avgCost;

      const newMenu = menuData.map(meal => {
        const stats = calcMealMatrix(meal.dishes);
        let newDishes = [...meal.dishes];
        if (stats.avgCost > MAX_COST) {
          const expensiveIdx = newDishes.slice(0, 2).findIndex(id => MENU_CATALOG.MAIN[id]?.type === 'EXPENSIVE');
          if (expensiveIdx !== -1) {
            const cheapOptions = Object.keys(MENU_CATALOG.MAIN).filter(id => MENU_CATALOG.MAIN[id].type === 'CHEAP' && !newDishes.includes(id));
            if (cheapOptions.length > 0) {
              const oldDishCost = calcDishStats(newDishes[expensiveIdx]).cost;
              newDishes[expensiveIdx] = cheapOptions[0];
              const newDishCost = calcDishStats(cheapOptions[0]).cost;
              costSaved += (oldDishCost - newDishCost); replacedCount++;
            }
          }
        }
        return { ...meal, dishes: newDishes };
      });

      if (replacedCount > 0) {
        const newAvgCost = newMenu.reduce((s, m) => s + calcMealMatrix(m.dishes).avgCost, 0) / newMenu.length;
        setMenuData(newMenu); 
        setToast({ title: 'Tối ưu thành công!', msg: `Đã đổi ${replacedCount} món. Cost TB giảm từ ${formatMoney(oldAvgCost)} xuống ${formatMoney(newAvgCost)}.`, saved: costSaved });
        setTimeout(() => setToast(null), 5000);
      } else {
        alert('Toàn bộ thực đơn tuần này đã đạt chuẩn < 20.000đ/bữa. Không cần tối ưu!');
      }
    } catch (error) { alert("Lỗi AI: " + error.message); }
  };

  // ==========================================
  // THUẬT TOÁN RANDOM 28 COMBO ĐA DẠNG & CHUẨN COST
  // ==========================================
  const generateRandomCombos = () => {
    const allMains = Object.keys(MENU_CATALOG.MAIN); // Lấy cả món đắt và rẻ để random
    const allSides = Object.keys(MENU_CATALOG.SIDE);
    const allVegs = Object.keys(MENU_CATALOG.VEG);
    const allSoups = Object.keys(MENU_CATALOG.SOUP);

    const newCombos = DAYS.map(day => {
      const dayCombos = [];
      for (let i = 0; i < 4; i++) {
        // 1. Random chọn món
        const shuffledMains = [...allMains].sort(() => 0.5 - Math.random());
        let selectedMains = shuffledMains.slice(0, 2);
        let selectedSide = allSides[Math.floor(Math.random() * allSides.length)];
        let selectedVeg = allVegs[Math.floor(Math.random() * allVegs.length)];
        let selectedSoup = allSoups[Math.floor(Math.random() * allSoups.length)];

        let testDishes = [...selectedMains, selectedSide, selectedVeg, selectedSoup, 'R01'];
        let stats = calcMealMatrix(testDishes);

        // 2. Nếu vượt 20k, tự động đổi món đắt sang món rẻ
        if (stats.avgCost > MAX_COST) {
          const expIdx = testDishes.slice(0, 2).findIndex(id => MENU_CATALOG.MAIN[id].type === 'EXPENSIVE');
          if (expIdx !== -1) {
            const cheapOpts = Object.keys(MENU_CATALOG.MAIN).filter(id => MENU_CATALOG.MAIN[id].type === 'CHEAP' && !testDishes.includes(id));
            if (cheapOpts.length > 0) {
              testDishes[expIdx] = cheapOpts[0];
              stats = calcMealMatrix(testDishes); // Tính lại cost
            }
          }
        }

        dayCombos.push({
          id: `${day}-COMBO-${i+1}`,
          shift: i < 2 ? 'Trưa' : 'Chiều',
          dishes: testDishes,
          stats
        });
      }
      return { day, combos: dayCombos };
    });

    setRandomCombos(newCombos);
    setShowRandomModal(true);
  };

  const applyRandomCombo = (day, shift, newDishes) => {
    setMenuData(prev => prev.map(meal => {
      if (meal.day === day && meal.shift === shift) {
        return { ...meal, dishes: newDishes };
      }
      return meal;
    }));
    setToast({ title: 'Đã áp dụng Combo!', msg: `Thực đơn ${shift} ngày ${day} đã được cập nhật.`, saved: 0 });
    setTimeout(() => setToast(null), 3000);
  };

  const calculateSupplyPlan = () => {
    const dayMenu = menuData.filter(m => m.day === 'Thứ 2'); 
    const lunchMenu = dayMenu.find(m => m.shift === 'Trưa');
    const dinnerMenu = dayMenu.find(m => m.shift === 'Chiều');
    const materials = {};
    const addMaterial = (dishId, qtyFactor) => {
      if (!dishId) return;
      const stats = calcDishStats(dishId);
      if (!stats.ingKey) return;
      if (!materials[stats.ingKey]) materials[stats.ingKey] = 0;
      materials[stats.ingKey] += (stats.rawWeight * qtyFactor); 
    };
    const processMeal = (meal, totalQty) => {
      if (!meal) return;
      const mainQty = (totalQty * 2) / 4; 
      addMaterial(meal.dishes[0], mainQty); addMaterial(meal.dishes[1], mainQty);
      const sideQty = (totalQty * 1) / 2; addMaterial(meal.dishes[2], sideQty);
      const vegQty = (totalQty * 1) / 3; addMaterial(meal.dishes[3], vegQty);
      addMaterial(meal.dishes[4], totalQty); addMaterial(meal.dishes[5], totalQty);
      materials['gia_vi'] = (materials['gia_vi'] || 0) + (totalQty * 10); 
    };
    processMeal(lunchMenu, supplyParams.lunchQty);
    processMeal(dinnerMenu, supplyParams.dinnerQty);
    return Object.entries(materials).map(([key, totalRawWeightGram]) => {
      const ing = INGREDIENTS[key];
      const weightInKg = totalRawWeightGram / 1000; 
      const packagesNeeded = Math.ceil(weightInKg / ing.packaging);
      return { name: ing.name, totalWeight: weightInKg, unit: ing.unit, packaging: ing.packaging, packagesNeeded, estimatedCost: weightInKg * ing.price };
    }).sort((a, b) => b.totalWeight - a.totalWeight);
  };

  const supplyPlanData = useMemo(() => showSupplyModal ? calculateSupplyPlan() : [], [showSupplyModal, supplyParams, menuData]);
  const totalSupplyCost = supplyPlanData.reduce((sum, item) => sum + item.estimatedCost, 0);

  const timelineSteps = [
    { time: '07:00 - 08:00', title: 'Nhập nguyên liệu tại Cổng B1', desc: 'Thủ kho & Bếp trưởng cân, kiểm định chất lượng, nhập kho.', icon: Truck },
    { time: '08:00 - 09:30', title: 'Sơ chế & Pha lóc', desc: 'Phụ bếp sơ chế thịt, rau củ. Nấu nước dùng, hầm xương.', icon: ChefHat },
    { time: '09:30 - 10:15', title: 'Nấu nướng & Đóng gói', desc: 'Hoàn thiện các món ăn, chia suất, dán tem nhãn nhiệt.', icon: PackageOpen },
    { time: '10:15 - 10:30', title: 'Vận chuyển lên Tầng 2', desc: 'Bê xe đẩy hàng lên quầy POS Tầng 2 để chuẩn bị mở bán.', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans relative overflow-hidden">
      
      {/* CSS IN ẤN: Sửa lỗi ngắt trang & bảng dài */}
      <style>{`
        @media print {
          body { -webkit-print-color-adjust: exact; background-color: white; }
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            height: auto !important; 
            overflow: visible !important;
            padding: 0;
            margin: 0;
          }
          .no-print { display: none !important; }
          
          /* Kỹ thuật ngắt trang khi in bảng dài */
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in { animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* TOAST THÔNG BÁO */}
      {toast && (
        <div className="fixed top-6 right-6 z-[200] bg-emerald-600 text-white px-5 py-4 rounded-xl shadow-2xl flex items-start gap-4 animate-slide-in max-w-sm no-print">
          <div className="bg-white/20 p-2 rounded-full shrink-0"><Sparkles className="w-6 h-6 text-yellow-300" /></div>
          <div className="flex-1">
            <h4 className="font-bold text-lg">{toast.title}</h4>
            <p className="text-emerald-50 text-sm mt-1 leading-snug">{toast.msg}</p>
            {toast.saved > 0 && <div className="mt-2 bg-emerald-700/50 px-2 py-1 rounded inline-block text-xs font-bold">Tiết kiệm: {formatMoney(toast.saved)} / bữa</div>}
          </div>
          <button onClick={() => setToast(null)} className="text-emerald-200 hover:text-white transition"><X className="w-5 h-5"/></button>
        </div>
      )}

      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-7 h-7 text-blue-600" /> Menu Cost Control AI
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Tự động tối ưu Food Cost dưới 50% (Max 20.000đ/suất)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={generateRandomCombos} className="px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-purple-700 transition flex items-center gap-2">
            <Dices className="w-4 h-4" /> Gợi ý 28 Combo
          </button>
          <button onClick={() => setShowSupplyModal(true)} className="px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-emerald-700 transition flex items-center gap-2">
            <PackageOpen className="w-4 h-4" /> Kế hoạch Nhập kho
          </button>
          <button onClick={() => setShowPrintMenuModal(true)} className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition flex items-center gap-2">
            <Printer className="w-4 h-4" /> In Thực đơn
          </button>
          <button onClick={runAIOptimization} className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:scale-[1.02] transition-all flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-300" /> AI Tối ưu
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 no-print">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Ngân sách mục tiêu</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">20.000 đ</div>
        </div>
        <div className={`rounded-xl border p-4 shadow-sm ${kpis.avgCost > MAX_COST ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className={`text-xs font-bold uppercase ${kpis.avgCost > MAX_COST ? 'text-red-600' : 'text-emerald-600'}`}>Cost TB Thực tế</div>
          <div className={`text-2xl font-bold mt-1 ${kpis.avgCost > MAX_COST ? 'text-red-700' : 'text-emerald-700'}`}>{formatMoney(kpis.avgCost)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Calo TB / Bữa</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{formatCalo(kpis.avgCalo)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-center">
           <div className="text-xs font-bold text-slate-500 uppercase mb-2">Trạng thái Tuần</div>
           <div className="flex gap-2 text-sm font-bold">
             <span className="text-emerald-600 bg-emerald-100 px-3 py-1 rounded-lg flex items-center gap-1"><CheckCircle className="w-4 h-4"/> {kpis.standard} Đạt</span>
             <span className="text-red-600 bg-red-100 px-3 py-1 rounded-lg flex items-center gap-1"><AlertTriangle className="w-4 h-4"/> {kpis.overBudget} Vượt</span>
           </div>
        </div>
      </div>

      {/* BẢNG MA TRẬN TUẦN */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold w-24">Ngày</th>
                <th className="px-4 py-3 font-semibold w-20">Bữa</th>
                <th className="px-4 py-3 font-semibold min-w-[280px]">Bộ món</th>
                <th className="px-4 py-3 font-semibold text-right">Calo (TB)</th>
                <th className="px-4 py-3 font-semibold text-right">Cost TB</th>
                <th className="px-4 py-3 font-semibold text-center">Tỷ lệ Cost</th>
                <th className="px-4 py-3 font-semibold text-center">Đánh giá</th>
                <th className="px-4 py-3 font-semibold text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {menuData.map((meal) => {
                const stats = calcMealMatrix(meal.dishes);
                const isOver = stats.avgCost > MAX_COST;
                const isNear = stats.avgCost > MAX_COST * 0.9 && !isOver;
                
                return (
                  <tr key={meal.id} className={`transition-all duration-500 ${isOver ? 'bg-red-50/40 hover:bg-red-50/80' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-3 font-bold text-slate-800">{meal.day}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${meal.shift === 'Trưa' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>{meal.shift}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[350px]">
                        {meal.dishes.map((id, idx) => {
                          const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                          if (!dish) return null;
                          const isMain = !!MENU_CATALOG.MAIN[id];
                          return (
                            <span key={idx} className={`px-2 py-0.5 rounded text-[11px] border transition-colors duration-500 ${isMain ? 'font-black text-red-600 bg-red-50 border-red-300 shadow-sm' : 'font-semibold text-slate-700 bg-slate-100 border-slate-200'}`}>
                              {dish.name}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-600">{formatCalo(stats.avgCalo)}</td>
                    <td className={`px-4 py-3 text-right font-bold ${isOver ? 'text-red-600' : 'text-slate-800'}`}>{formatMoney(stats.avgCost)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center gap-2 justify-center">
                        <div className="w-full bg-slate-200 rounded-full h-2 max-w-[60px] overflow-hidden">
                          <div className={`h-2 rounded-full transition-all duration-500 ${isOver ? 'bg-red-500' : isNear ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(stats.foodCostRatio, 100)}%` }}></div>
                        </div>
                        <span className={`text-xs font-bold w-10 ${isOver ? 'text-red-600' : 'text-slate-600'}`}>{stats.foodCostRatio.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isOver ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-md"><AlertTriangle className="w-3.5 h-3.5" /> Vượt</span> 
                       : isNear ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md"><Info className="w-3.5 h-3.5" /> Sát ngưỡng</span> 
                       : <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md"><CheckCircle className="w-3.5 h-3.5" /> Đạt</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setDetailModal(meal)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold transition">Xem định lượng</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==========================================
          MODAL: 28 COMBO GỢI Ý (ĐÃ ĐƯA NÚT ĐẢO LÊN TRÊN)
      ========================================== */}
      {showRandomModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl overflow-hidden my-8 animate-fadeIn print-area relative">
            
            {/* Thanh Header Modal (Chứa nút Đảo Combo) */}
            <div className="bg-purple-700 px-6 py-4 flex flex-col md:flex-row justify-between items-center text-white print:bg-white print:text-black print:border-b-2 print:border-black gap-4">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2"><Dices className="w-6 h-6 text-yellow-300 print:text-black"/> Gợi ý 28 Combo Đa dạng</h2>
                <p className="text-sm text-purple-200 mt-1 print:text-slate-600">4 Combo/ngày (2 Trưa + 2 Chiều) • Tất cả đều đạt Cost &lt; 20.000đ (50%)</p>
              </div>
              
              <div className="flex gap-2 no-print">
                <button onClick={generateRandomCombos} className="px-4 py-2 bg-white text-purple-700 font-bold rounded-lg hover:bg-purple-50 transition flex items-center gap-2 shadow-sm">
                  <RefreshCw className="w-4 h-4"/> Đảo lại Combo khác
                </button>
                <button onClick={() => window.print()} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg shadow-md hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4" /> In Gợi ý</button>
                <button onClick={() => setShowRandomModal(false)} className="px-3 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600"><X className="w-5 h-5"/></button>
              </div>
            </div>

            <div className="p-6">
              <table className="w-full border-collapse border border-slate-300 text-sm print:border-black">
                <thead className="bg-slate-100 print:bg-gray-100">
                  <tr>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black w-24">Ngày</th>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black w-28">Bữa</th>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black">Bộ món (2 Mặn + 1 Phụ + 1 Rau + Canh + Cơm)</th>
                    <th className="border border-slate-300 px-3 py-2 text-right print:border-black w-24">Cost</th>
                    <th className="border border-slate-300 px-3 py-2 text-center print:border-black w-20 no-print">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {randomCombos.map((dayData) => (
                    <React.Fragment key={dayData.day}>
                      {dayData.combos.map((combo, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          {idx === 0 && (
                            <td rowSpan={4} className="border border-slate-300 px-3 py-2 font-bold text-center print:border-black align-middle">
                              {dayData.day}
                            </td>
                          )}
                          <td className="border border-slate-300 px-3 py-2 print:border-black font-semibold">
                            {combo.shift} (Gợi ý {idx % 2 + 1})
                          </td>
                          <td className="border border-slate-300 px-3 py-2 print:border-black">
                            <div className="flex flex-wrap gap-1">
                              {combo.dishes.map(id => {
                                const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                                if (!dish) return null;
                                const isMain = !!MENU_CATALOG.MAIN[id];
                                return (
                                  <span key={id} className={`px-1.5 py-0.5 rounded text-[11px] ${isMain ? 'font-bold text-red-600 print:text-black' : 'text-slate-600'}`}>
                                    {dish.name}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-right font-bold text-emerald-600 print:text-black print:border-black">
                            {formatMoney(combo.stats.avgCost)}
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-center print:border-black no-print">
                            <button 
                              onClick={() => { applyRandomCombo(dayData.day, combo.shift, combo.dishes); setShowRandomModal(false); }}
                              className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold hover:bg-blue-200 transition"
                            >
                              Áp dụng
                            </button>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KẾ HOẠCH CUNG ỨNG */}
      {showSupplyModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden my-8 animate-fadeIn print-area relative">
            <div className="no-print absolute top-4 right-4 flex gap-2 z-10">
              <button onClick={() => window.print()} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg shadow-md hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4" /> In Phiếu</button>
              <button onClick={() => setShowSupplyModal(false)} className="px-4 py-2 bg-red-100 text-red-700 font-bold rounded-lg hover:bg-red-200"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-6 md:p-8 space-y-6">
              <div className="text-center mb-6 border-b border-slate-300 pb-4">
                <h2 className="text-2xl font-black uppercase text-slate-800">Phiếu Yêu Cầu Nhập Nguyên Liệu</h2>
                <p className="font-semibold text-slate-600">Bếp ăn Bệnh viện Bạch Mai Cơ sở 2 (HNM)</p>
                <p className="text-sm italic text-slate-500">Ngày sản xuất: {new Date(supplyParams.date).toLocaleDateString('vi-VN')}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-6 items-end no-print">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày sản xuất</label>
                  <input type="date" className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.date} onChange={e => setSupplyParams({...supplyParams, date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Số suất Bữa Trưa</label>
                  <input type="number" className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-amber-600 outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.lunchQty} onChange={e => setSupplyParams({...supplyParams, lunchQty: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Số suất Bữa Chiều</label>
                  <input type="number" className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-indigo-600 outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.dinnerQty} onChange={e => setSupplyParams({...supplyParams, dinnerQty: Number(e.target.value)})} />
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col print:border-black">
                  <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center print:bg-white">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2"><Scale className="w-5 h-5 text-blue-600"/> Định lượng thô cần nhập</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap border-collapse print:border-2 print:border-black">
                      <thead className="bg-slate-100 border-b text-slate-600 print:bg-gray-100">
                        <tr>
                          <th className="px-4 py-3 font-semibold border print:border-black">Nguyên liệu</th>
                          <th className="px-4 py-3 font-semibold text-right border print:border-black">Tổng KL</th>
                          <th className="px-4 py-3 font-semibold text-center border print:border-black">Quy cách</th>
                          <th className="px-4 py-3 font-semibold text-right border print:border-black">SL Nhập</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-black">
                        {supplyPlanData.map((item, idx) => (
                          <tr key={idx} className="hover:bg-blue-50/50 transition">
                            <td className="px-4 py-3 font-bold text-slate-800 border print:border-black">{item.name}</td>
                            <td className="px-4 py-3 text-right font-bold text-blue-600 border print:border-black">{formatNum(item.totalWeight)} {item.unit}</td>
                            <td className="px-4 py-3 text-center text-slate-500 text-xs border print:border-black">Thùng {item.packaging}kg</td>
                            <td className="px-4 py-3 text-right border print:border-black">
                              <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded font-black print:bg-transparent print:border-none">{item.packagesNeeded} thùng</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 print:bg-white">
                        <tr>
                          <td colSpan="3" className="px-4 py-3 font-bold text-right border print:border-black text-slate-700">Tổng chi phí dự kiến:</td>
                          <td className="px-4 py-3 text-right font-black text-emerald-600 border print:border-black text-lg">{formatMoney(totalSupplyCost)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 print:border-black">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-6"><Clock className="w-5 h-5 text-indigo-600"/> Tiến độ Sản xuất (B1)</h3>
                  <div className="relative border-l-2 border-indigo-200 ml-3 space-y-6 pb-4 print:border-black">
                    {timelineSteps.map((step, idx) => {
                      const Icon = step.icon;
                      return (
                        <div key={idx} className="relative pl-6">
                          <div className="absolute -left-[17px] top-1 bg-white p-1 rounded-full border-2 border-indigo-500 print:border-black">
                            <Icon className="w-4 h-4 text-indigo-600 print:text-black" />
                          </div>
                          <div className="text-xs font-black text-indigo-600 mb-0.5 print:text-black">{step.time}</div>
                          <div className="font-bold text-slate-800 text-sm">{step.title}</div>
                          <div className="text-xs text-slate-500 mt-1 leading-snug">{step.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="hidden print:flex justify-between px-10 mt-16">
                <div className="text-center"><p className="font-bold text-lg">Bếp trưởng lập phiếu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold text-lg">Thủ kho xác nhận</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL IN THỰC ĐƠN */}
      {showPrintMenuModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-none shadow-2xl w-full max-w-4xl min-h-[90vh] print-area relative animate-fadeIn text-black">
            <div className="no-print absolute top-4 right-4 flex gap-2">
              <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 flex items-center gap-2"><Printer className="w-4 h-4" /> In Ngay</button>
              <button onClick={() => setShowPrintMenuModal(false)} className="px-4 py-2 bg-slate-200 text-slate-800 font-bold rounded-lg hover:bg-slate-300">Đóng</button>
            </div>
            <div className="p-8 md:p-12">
              <div className="text-center mb-8 border-b-2 border-black pb-4">
                <h2 className="text-2xl font-black uppercase mb-1">Thực đơn Tuần - HNM KitchenOS</h2>
                <p className="font-semibold">Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)</p>
              </div>
              <table className="w-full border-collapse border-2 border-black text-sm mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black px-2 py-2 text-center font-bold">Ngày</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Bữa</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Món Mặn (2/4)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Món Phụ (1/2)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Rau (1/3)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Canh & Cơm</th>
                  </tr>
                </thead>
                <tbody>
                  {menuData.map((meal) => {
                    const mains = meal.dishes.slice(0, 2).map(id => MENU_CATALOG.MAIN[id]?.name);
                    const sides = [MENU_CATALOG.SIDE[meal.dishes[2]]?.name];
                    const vegs = [MENU_CATALOG.VEG[meal.dishes[3]]?.name];
                    const soups = [MENU_CATALOG.SOUP[meal.dishes[4]]?.name];
                    const rice = MENU_CATALOG.RICE[meal.dishes[5]]?.name;
                    return (
                      <tr key={meal.id}>
                        <td className="border border-black px-2 py-2 text-center font-bold">{meal.day}</td>
                        <td className="border border-black px-2 py-2 text-center font-bold">{meal.shift}</td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4 font-bold">{mains.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{sides.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{vegs.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{soups.map((m, i) => <li key={i}>{m}</li>)}{rice && <li>{rice}</li>}</ul></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex justify-between px-10 mt-12">
                <div className="text-center"><p className="font-bold text-lg">Người lập biểu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold text-lg">Bếp trưởng phê duyệt</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT ĐỊNH LƯỢNG */}
      {detailModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold flex items-center gap-2"><ChefHat className="w-5 h-5 text-blue-400"/> Định lượng: {detailModal.day} ({detailModal.shift})</h3>
              <button onClick={() => setDetailModal(null)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-3 gap-3 mb-2">
                 <div className="bg-slate-50 p-3 rounded-lg border text-center"><div className="text-xs text-slate-500 font-bold uppercase">Cost Thấp</div><div className="font-bold text-emerald-600 mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).minCost)}</div></div>
                 <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-center"><div className="text-xs text-blue-600 font-bold uppercase">Cost TB</div><div className="font-bold text-blue-700 text-lg mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).avgCost)}</div></div>
                 <div className="bg-rose-50 p-3 rounded-lg border border-rose-200 text-center"><div className="text-xs text-rose-600 font-bold uppercase">Cost Cao</div><div className="font-bold text-rose-700 mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).maxCost)}</div></div>
              </div>
              {detailModal.dishes.map((id, idx) => {
                const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                if (!dish) return null;
                const ing = INGREDIENTS[dish.ing]; const stats = calcDishStats(id);
                return (
                  <div key={idx} className="flex justify-between items-center p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                    <div className="flex-1"><div className="font-bold text-slate-800 flex items-center gap-2">{dish.name}{MENU_CATALOG.MAIN[id]?.type === 'EXPENSIVE' && <span className="bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded">Đắt</span>}</div><div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Scale className="w-3 h-3"/> {ing.name} • Định lượng: {ing.raw}g (Hao hụt {ing.yieldRate*100}%)</div></div>
                    <div className="text-right"><div className="text-sm font-bold text-amber-600">{formatCalo(stats.calo)}</div><div className="text-xs font-bold text-blue-600">{formatMoney(stats.cost)}</div></div>
                  </div>
                );
              })}
            </div>
            <div className="p-5 border-t bg-slate-50 shrink-0 flex justify-between items-center"><span className="font-bold text-slate-700">Tổng Calo TB:</span><div className="text-lg font-black text-amber-600">{formatCalo(calcMealMatrix(detailModal.dishes).avgCalo)}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/payroll/PayrollManager.tsx">
import { useState, useEffect } from 'react';
import { 
  Wallet, ShieldCheck, Utensils, Search, FileSpreadsheet, 
  Lock, Eye, X, Calculator, TrendingUp 
} from 'lucide-react';

// ==========================================
// HÀM TIỆN ÍCH
// ==========================================
const formatVND = (amount: number) => {
  if (!amount || amount === 0) return <span className="text-slate-400">—</span>;
  return <span>{Math.round(amount).toLocaleString('vi-VN')} đ</span>;
};

const getRoleBadge = (role: string) => {
  switch (role) {
    case 'KITCHEN_MANAGER': return <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Quản lý chung</span>;
    case 'HEAD_CHEF': return <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Bếp trưởng</span>;
    case 'CHEF': return <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Đầu bếp chính</span>;
    case 'SERVER_CASHIER': return <span className="bg-teal-100 text-teal-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Thu ngân & PV</span>;
    case 'CLEANER_WASHER': return <span className="bg-slate-200 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Tạp vụ & Rửa</span>;
    default: return <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-[11px] font-bold">{role}</span>;
  }
};

// ==========================================
// MOCK DATA (Sẽ thay bằng API gọi Supabase sau)
// ==========================================
const initialMockData = [
  { id: '1', name: 'Nguyễn Văn A', role: 'KITCHEN_MANAGER', baseSalary: 15000000, insuranceSalary: 6000000, workdays: 26, earlyShifts: 4, otHours: 0, advance: 0, isInsuranceEnabled: true },
  { id: '2', name: 'Trần Thị B', role: 'HEAD_CHEF', baseSalary: 12000000, insuranceSalary: 5000000, workdays: 24, earlyShifts: 10, otHours: 5, advance: 1000000, isInsuranceEnabled: true },
  { id: '3', name: 'Lê Văn C', role: 'CHEF', baseSalary: 8000000, insuranceSalary: 4500000, workdays: 26, earlyShifts: 0, otHours: 10, advance: 0, isInsuranceEnabled: true },
  { id: '4', name: 'Phạm Thị D', role: 'SERVER_CASHIER', baseSalary: 6000000, insuranceSalary: 4500000, workdays: 2, earlyShifts: 1, otHours: 0, advance: 0, isInsuranceEnabled: false }, // Nhân viên mới, 2 công, tắt BH
  { id: '5', name: 'Hoàng Văn E', role: 'CLEANER_WASHER', baseSalary: 5000000, insuranceSalary: 4500000, workdays: 0, earlyShifts: 0, otHours: 0, advance: 0, isInsuranceEnabled: true },
];

export default function PayrollManager() {
  const [payrollData, setPayrollData] = useState<any[]>(initialMockData);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<any>(null);

  // Hàm tính toán toàn bộ dữ liệu
  const processedData = payrollData.map(emp => {
    // 1. Lương theo công (Chia 26 ngày công chuẩn)
    const luongTheoCong = Math.round((emp.baseSalary / 26) * emp.workdays);
    
    // 2. Phụ cấp (Cơm 30k/công + Sáng 15k/ca sớm + Tăng ca 50k/giờ)
    const tienAnCa = emp.workdays * 30000;
    const tienAnSang = emp.earlyShifts * 15000;
    const tienTangCa = emp.otHours * 50000;
    const tienPhuCap = tienAnCa + tienAnSang + tienTangCa;
    
    // 3. Trích BHXH (Chỉ trừ khi làm >= 14 công VÀ Kế toán bật checkbox)
    const trichBHXH = (emp.workdays >= 14 && emp.isInsuranceEnabled) ? Math.round(emp.insuranceSalary * 0.105) : 0;
    const congTyDongBH = (emp.workdays >= 14 && emp.isInsuranceEnabled) ? Math.round(emp.insuranceSalary * 0.215) : 0;
    
    // 4. Thực lĩnh
    const thucLinh = luongTheoCong + tienPhuCap - trichBHXH - emp.advance;

    return {
      ...emp,
      luongTheoCong,
      tienAnCa,
      tienAnSang,
      tienTangCa,
      tienPhuCap,
      trichBHXH,
      congTyDongBH,
      thucLinh
    };
  });

  // Tính toán KPIs
  const totalFund = processedData.reduce((sum, item) => sum + item.thucLinh, 0);
  const totalInsuranceEmp = processedData.reduce((sum, item) => sum + item.trichBHXH, 0);
  const totalInsuranceComp = processedData.reduce((sum, item) => sum + item.congTyDongBH, 0);
  const totalMeal = processedData.reduce((sum, item) => sum + item.tienPhuCap, 0);

  // Cập nhật State khi Kế toán sửa trực tiếp trên bảng
  const handleUpdate = (id: string, field: string, value: any) => {
    setPayrollData(prev => prev.map(emp => emp.id === id ? { ...emp, [field]: value } : emp));
  };

  const filteredData = processedData.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Xuất Excel (CSV)
  const handleExportExcel = () => {
    const headers = ['Nhân viên', 'Chức vụ', 'Lương CB', 'Công', 'Ca sớm', 'Tăng ca', 'Lương công', 'Phụ cấp', 'BHXH trừ', 'Tạm ứng', 'Thực lĩnh'];
    const rows = filteredData.map(r => [
      r.name, r.role, r.baseSalary, r.workdays, r.earlyShifts, r.otHours, r.luongTheoCong, r.tienPhuCap, r.trichBHXH, r.advance, r.thucLinh
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BangLuong_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bảng công & Tính lương</h1>
          <p className="text-sm text-slate-500">Quản lý lương, bảo hiểm và phúc lợi nhân sự</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button onClick={handleExportExcel} className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <FileSpreadsheet size={18} /> Xuất Excel
          </button>
          <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <Lock size={18} /> Chốt bảng lương
          </button>
        </div>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><Wallet size={16} className="text-emerald-500"/> Tổng quỹ lương thực lĩnh</p>
          <p className="text-2xl font-black text-slate-800">{formatVND(totalFund)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><ShieldCheck size={16} className="text-blue-500"/> BHXH NV đóng (10.5%)</p>
          <p className="text-2xl font-black text-blue-600">{formatVND(totalInsuranceEmp)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><TrendingUp size={16} className="text-purple-500"/> BHXH C.ty đóng (21.5%)</p>
          <p className="text-2xl font-black text-purple-600">{formatVND(totalInsuranceComp)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><Utensils size={16} className="text-orange-500"/> Phúc lợi ăn uống</p>
          <p className="text-2xl font-black text-orange-600">{formatVND(totalMeal)}</p>
        </div>
      </div>

      {/* BẢNG LƯƠNG */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" placeholder="Tìm nhân viên..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3">Nhân viên</th>
                <th className="p-3 text-center">Công</th>
                <th className="p-3 text-center">Sáng sớm</th>
                <th className="p-3 text-right">Lương CB</th>
                <th className="p-3 text-right">Lương công</th>
                <th className="p-3 text-right text-orange-600">Phụ cấp</th>
                <th className="p-3 text-center">Đóng BH</th>
                <th className="p-3 text-right text-blue-600">Trừ BHXH</th>
                <th className="p-3 text-right text-purple-600">Tạm ứng</th>
                <th className="p-3 text-right text-slate-800">Thực lĩnh</th>
                <th className="p-3 text-center"></th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-3">
                    <div className="font-bold text-slate-800 text-sm mb-0.5">{row.name}</div>
                    <div>{getRoleBadge(row.role)}</div>
                  </td>
                  <td className="p-3 text-center">
                    <input type="number" value={row.workdays} onChange={(e) => handleUpdate(row.id, 'workdays', Number(e.target.value))} className="w-14 text-center border rounded p-1 font-bold text-sm focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-center">
                    <input type="number" value={row.earlyShifts} onChange={(e) => handleUpdate(row.id, 'earlyShifts', Number(e.target.value))} className="w-14 text-center border rounded p-1 text-sm focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-right text-slate-500 text-xs">{formatVND(row.baseSalary)}</td>
                  <td className="p-3 text-right font-semibold">{formatVND(row.luongTheoCong)}</td>
                  <td className="p-3 text-right text-orange-600 text-xs font-semibold">{formatVND(row.tienPhuCap)}</td>
                  <td className="p-3 text-center">
                    <input type="checkbox" checked={row.isInsuranceEnabled} onChange={(e) => handleUpdate(row.id, 'isInsuranceEnabled', e.target.checked)} className="w-4 h-4 accent-emerald-600 cursor-pointer" title="Bật/tắt đóng BHXH tháng này" />
                  </td>
                  <td className="p-3 text-right text-red-500 text-xs font-semibold">{row.trichBHXH > 0 ? `-${Math.round(row.trichBHXH).toLocaleString()} đ` : '—'}</td>
                  <td className="p-3 text-right">
                    <input type="number" value={row.advance} onChange={(e) => handleUpdate(row.id, 'advance', Number(e.target.value))} className="w-20 text-right border rounded p-1 text-xs text-purple-600 focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-right font-black text-blue-700 bg-blue-50/30">{formatVND(row.thucLinh)}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => { setSelectedEmp(row); setIsModalOpen(true); }} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition" title="Xem phiếu lương">
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PHIẾU LƯƠNG (PAYSLIP) */}
      {isModalOpen && selectedEmp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Phiếu Lương</h2>
                <p className="text-slate-300 text-sm mt-1">Kỳ lương: Tháng {selectedMonth.split('-')[1]}/{selectedMonth.split('-')[0]}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600 p-1.5 rounded-lg transition"><X size={20}/></button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6 pb-4 border-b border-dashed">
                <p className="font-bold text-lg">{selectedEmp.name}</p>
                <div className="mt-1">{getRoleBadge(selectedEmp.role)}</div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương cơ bản:</span>
                  <span className="font-semibold">{formatVND(selectedEmp.baseSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương theo công ({selectedEmp.workdays}/26):</span>
                  <span className="font-semibold">{formatVND(selectedEmp.luongTheoCong)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp ăn ca ({selectedEmp.workdays} công):</span>
                  <span className="font-semibold text-emerald-600">+{formatVND(selectedEmp.tienAnCa)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp ăn sáng ({selectedEmp.earlyShifts} ca):</span>
                  <span className="font-semibold text-emerald-600">+{formatVND(selectedEmp.tienAnSang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trích nộp BHXH (10.5%):</span>
                  <span className="font-semibold text-red-500">-{formatVND(selectedEmp.trichBHXH)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tạm ứng:</span>
                  <span className="font-semibold text-purple-600">-{formatVND(selectedEmp.advance)}</span>
                </div>
                
                <div className="pt-4 mt-2 border-t-2 border-slate-200 flex justify-between items-center">
                  <span className="font-bold text-slate-800 uppercase">Thực lĩnh:</span>
                  <span className="font-black text-xl text-blue-700">{formatVND(selectedEmp.thucLinh)}</span>
                </div>
              </div>
            </div>
            
            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition">Đóng</button>
              <button className="px-4 py-2 text-sm font-bold text-white bg-slate-800 rounded-lg hover:bg-slate-900 transition">In phiếu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/pos/Floor2POSScreen.jsx">
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Utensils, Coffee, Soup, Search, ShoppingCart, Trash2, Plus, Minus,
  CreditCard, Banknote, QrCode, User, CheckCircle, X, Printer,
  LayoutGrid, RotateCcw, AlertCircle, Users, Contact, Check
} from 'lucide-react';

// ==========================================
// HELPERS & CONSTANTS
// ==========================================
const formatMoney = (val) => {
  if (!val) return '0 đ';
  return Math.round(val).toLocaleString('vi-VN') + ' đ';
};

const CATEGORIES = [
  { id: 'ALL', name: 'Tất cả món', icon: LayoutGrid },
  { id: 'COM', name: 'Cơm', icon: Utensils },
  { id: 'PHO', name: 'Phở', icon: Soup },
  { id: 'BUN', name: 'Bún Chả', icon: Utensils },
  { id: 'CHAO', name: 'Cháo', icon: Soup },
  { id: 'CAFE', name: 'Cafe & Nước Ép', icon: Coffee },
];

const CUSTOMER_TYPES = [
  { id: 'GUEST', label: 'Khách lẻ', icon: User },
  { id: 'DOCTOR', label: 'Y Bác sĩ', icon: Contact },
  { id: 'STAFF', label: 'Nhân viên', icon: Users },
];

// Mock Data với Modifiers (Tùy chọn)
const MOCK_MENU = [
  // Cơm
  { id: 'C01', cat: 'COM', name: 'Cơm sườn nướng', keywords: 'com suon cs', price: 45000, stock: 20, hasModifiers: false, icon: '🍛' },
  { id: 'C02', cat: 'COM', name: 'Cơm gà xối mỡ', keywords: 'com ga cg', price: 45000, stock: 15, hasModifiers: false, icon: '🍗' },
  { id: 'C03', cat: 'COM', name: 'Cơm cá kho tộ', keywords: 'com ca cc', price: 40000, stock: 0, hasModifiers: false, icon: '🐟' }, // Hết hàng
  
  // Phở (Có tuỳ chọn)
  { 
    id: 'P01', cat: 'PHO', name: 'Phở Bò', keywords: 'pho bo pb', price: 40000, stock: 50, hasModifiers: true, icon: '🍜',
    modifiers: [
      { group: 'Loại thịt', options: ['Tái', 'Chín', 'Nạm', 'Gầu'] },
      { group: 'Kích cỡ', options: ['Tiêu chuẩn', 'Lớn (+10k)'] }
    ]
  },
  { id: 'P02', cat: 'PHO', name: 'Phở Gà', keywords: 'pho ga pg', price: 35000, stock: 30, hasModifiers: false, icon: '🍲' },

  // Bún
  { id: 'B01', cat: 'BUN', name: 'Bún chả Hà Nội', keywords: 'bun cha bc', price: 35000, stock: 25, hasModifiers: false, icon: '🥢' },
  { id: 'B02', cat: 'BUN', name: 'Bún chả Nem cua', keywords: 'bun cha nem bcn', price: 45000, stock: 10, hasModifiers: false, icon: '🦀' },

  // Cháo
  { id: 'CH01', cat: 'CHAO', name: 'Cháo gà hạt sen', keywords: 'chao ga cg', price: 30000, stock: 12, hasModifiers: false, icon: '🥣' },
  { id: 'CH02', cat: 'CHAO', name: 'Cháo thịt bằm', keywords: 'chao thit ctb', price: 25000, stock: 20, hasModifiers: false, icon: '🍲' },

  // Cafe (Có tuỳ chọn)
  { 
    id: 'CF01', cat: 'CAFE', name: 'Cafe sữa đá', keywords: 'cafe sua cf', price: 25000, stock: 99, hasModifiers: true, icon: '🥤',
    modifiers: [
      { group: 'Đá / Đường', options: ['Bình thường', 'Ít đá', 'Không đường', 'Ít đường'] },
      { group: 'Kích cỡ', options: ['Vừa', 'Lớn (+5k)'] }
    ]
  },
  { id: 'CF02', cat: 'CAFE', name: 'Nước cam ép', keywords: 'nuoc cam nc', price: 30000, stock: 15, hasModifiers: false, icon: '🍊' },
];

export default function Floor2POSScreen() {
  const searchRef = useRef(null);

  // States
  const [activeCat, setActiveCat] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStock, setFilterStock] = useState(false); // Chỉ hiện món còn hàng
  const [cart, setCart] = useState([]);
  const [customerType, setCustomerType] = useState('GUEST');
  
  // Modifier Modal State
  const [modifierItem, setModifierItem] = useState(null);
  const [selectedModifiers, setSelectedModifiers] = useState({});

  // Payment Modal State
  const [showPayment, setShowPayment] = useState(false);
  const [payMethod, setPayMethod] = useState('CASH'); // CASH | QR | CARD
  const [cashReceived, setCashReceived] = useState('');

  // ==========================================
  // LOGIC TÌM KIẾM & LỌC
  // ==========================================
  const filteredMenu = useMemo(() => {
    return MOCK_MENU.filter(item => {
      const matchCat = activeCat === 'ALL' || item.cat === activeCat;
      const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || item.keywords.includes(searchTerm.toLowerCase());
      const matchStock = !filterStock || item.stock > 0;
      return matchCat && matchSearch && matchStock;
    });
  }, [activeCat, searchTerm, filterStock]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  // ==========================================
  // KEYBOARD SHORTCUTS (F2, F4, F9)
  // ==========================================
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0) { setPayMethod('CASH'); setShowPayment(true); }
      }
      if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) { handleProcessPayment(); }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]); // Dependency cart để F9 biết giỏ có hàng hay không

  // ==========================================
  // HANDLERS GIỎ HÀNG
  // ==========================================
  const handleItemClick = useCallback((item) => {
    if (item.stock <= 0) return; // Chặn nếu hết hàng
    
    if (item.hasModifiers) {
      setModifierItem(item);
      // Khởi tạo options mặc định
      const defaultMods = {};
      item.modifiers.forEach(m => defaultMods[m.group] = m.options[0]);
      setSelectedModifiers(defaultMods);
    } else {
      addToCart(item, {});
    }
  }, []);

  const addToCart = (item, mods) => {
    // Tạo ID duy nhất dựa trên món + tùy chọn (để gộp món giống nhau)
    const modString = Object.values(mods).join('_');
    const cartItemId = `${item.id}_${modString}`;
    
    // Tính giá tiền có cộng thêm phụ phí (nếu chọn size lớn)
    let extraPrice = 0;
    if (mods['Kích cỡ'] === 'Lớn (+10k)') extraPrice += 10000;
    if (mods['Kích cỡ'] === 'Lớn (+5k)') extraPrice += 5000;
    const finalPrice = item.price + extraPrice;

    setCart(prev => {
      const existing = prev.find(i => i.cartItemId === cartItemId);
      if (existing) {
        return prev.map(i => i.cartItemId === cartItemId ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...item, cartItemId, price: finalPrice, basePrice: item.price, qty: 1, mods }];
    });
  };

  const updateQty = (cartItemId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.cartItemId === cartItemId) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : item;
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const removeItem = (cartItemId) => setCart(prev => prev.filter(i => i.cartItemId !== cartItemId));
  const clearCart = () => { setCart([]); setShowPayment(false); };

  // ==========================================
  // HANDLERS THANH TOÁN
  // ==========================================
  const handleProcessPayment = () => {
    if (cart.length === 0) return;
    
    // Giả lập in bill & lưu DB
    console.log(`Đã thanh toán đơn ${cartTotal}đ bằng ${payMethod}`);
    
    // Reset ngay lập tức
    setShowPayment(false);
    clearCart();
    setCashReceived('');
  };

  // Render Modifiers Modal
  const handleConfirmModifiers = () => {
    addToCart(modifierItem, selectedModifiers);
    setModifierItem(null);
  };

  const changeAmount = Number(cashReceived) - cartTotal;

  // ==========================================
  // RENDER UI
  // ==========================================
  return (
    <div className="h-screen bg-slate-100 flex flex-col overflow-hidden font-sans select-none">
      
      {/* ===== HEADER ===== */}
      <header className="bg-white border-b border-slate-200 h-16 px-4 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3 w-1/3">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-md"><Utensils className="w-5 h-5" /></div>
          <div>
            <h1 className="font-bold text-lg text-slate-800 leading-tight">POS Tầng 2</h1>
            <p className="text-[11px] text-slate-500 font-bold">Thu ngân: <span className="text-blue-600">POS-T2-01</span></p>
          </div>
        </div>
        
        {/* Thanh Tìm kiếm (F2) */}
        <div className="relative w-1/3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            ref={searchRef}
            type="text" 
            placeholder="Tìm món (F2) - VD: 'bc', 'cf'..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-12 py-2 bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-xl text-sm font-semibold outline-none transition-all"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-white px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-400 border border-slate-200">F2</div>
        </div>

        {/* Trạng thái đơn */}
        <div className="w-1/3 flex justify-end items-center gap-4">
          <div className="bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase">Đơn hiện tại:</span>
            <span className="text-lg font-black text-slate-800">#{Math.floor(Math.random() * 900) + 100}</span>
          </div>
        </div>
      </header>

      {/* ===== MAIN BODY (65/35) ===== */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* === CỘT TRÁI (65%): MENU === */}
        <div className="flex-[2] flex flex-col min-w-0 bg-slate-50">
          
          {/* Categories */}
          <div className="p-3 bg-white border-b border-slate-200 shrink-0 overflow-x-auto no-scrollbar flex gap-2">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const isActive = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCat(cat.id)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-150 border-2 ${
                    isActive 
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-[1.02]' 
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Filter Bar */}
          <div className="px-4 py-2 bg-slate-50 flex justify-between items-center shrink-0">
            <span className="text-xs font-bold text-slate-500 uppercase">Danh sách món ({filteredMenu.length})</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={filterStock} 
                onChange={(e) => setFilterStock(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-xs font-bold text-slate-600">Chỉ hiện món còn hàng</span>
            </label>
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto p-4 pt-0">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredMenu.map(item => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  disabled={item.stock <= 0}
                  className={`bg-white p-3 rounded-2xl border-2 shadow-sm text-left flex flex-col justify-between h-32 relative overflow-hidden transition-all group ${
                    item.stock <= 0 
                      ? 'opacity-50 border-slate-200 cursor-not-allowed grayscale' 
                      : 'border-transparent hover:border-blue-400 hover:shadow-lg active:scale-95'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-3xl">{item.icon}</span>
                    {item.stock <= 0 ? (
                      <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded">Hết</span>
                    ) : item.stock < 10 ? (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded">Còn {item.stock}</span>
                    ) : null}
                  </div>
                  
                  <div>
                    <div className="font-bold text-slate-800 text-sm leading-tight line-clamp-2 mb-1 group-hover:text-blue-700">{item.name}</div>
                    <div className="flex justify-between items-center">
                      <span className="text-blue-600 font-black">{formatMoney(item.price)}</span>
                      {item.hasModifiers && <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">Tùy chọn</span>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* === CỘT PHẢI (35%): CART & CHECKOUT === */}
        <div className="flex-1 max-w-[420px] bg-white border-l border-slate-200 flex flex-col shadow-[-10px_0_20px_-10px_rgba(0,0,0,0.05)] z-10 shrink-0">
          
          {/* Cart Header & Customer Type */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-black text-slate-800 flex items-center gap-2 text-lg">
                <ShoppingCart className="w-5 h-5 text-blue-600" /> Giỏ hàng
                {totalItems > 0 && <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">{totalItems}</span>}
              </h2>
              {cart.length > 0 && (
                <button onClick={clearCart} className="text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 px-2 py-1 rounded flex items-center gap-1 transition">
                  <RotateCcw className="w-3 h-3" /> Xóa
                </button>
              )}
            </div>
            
            {/* Customer Toggle */}
            <div className="flex gap-1 bg-slate-200/60 p-1 rounded-xl">
              {CUSTOMER_TYPES.map(type => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.id}
                    onClick={() => setCustomerType(type.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      customerType === type.id ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/30">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <ShoppingCart className="w-16 h-16 mb-3 opacity-20" />
                <p className="text-sm font-bold">Giỏ hàng trống</p>
                <p className="text-xs">Chọn món để bắt đầu</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.cartItemId} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm animate-fadeIn">
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex-1 pr-2">
                      <span className="font-bold text-slate-800 text-sm leading-tight block">{item.name}</span>
                      {/* Hiển thị Modifiers */}
                      {Object.keys(item.mods).length > 0 && (
                        <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded inline-block mt-1">
                          {Object.values(item.mods).join(' • ')}
                        </span>
                      )}
                    </div>
                    <button onClick={() => removeItem(item.cartItemId)} className="text-slate-300 hover:text-red-500 transition p-1">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm font-black text-blue-600">{formatMoney(item.price)}</span>
                    <div className="flex items-center gap-1 bg-slate-100 rounded-lg border border-slate-200 p-1">
                      <button onClick={() => updateQty(item.cartItemId, -1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-slate-600 hover:text-blue-600 active:scale-90 transition">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-black text-sm">{item.qty}</span>
                      <button onClick={() => updateQty(item.cartItemId, 1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-slate-600 hover:text-blue-600 active:scale-90 transition">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout Panel */}
          <div className="p-4 border-t border-slate-200 bg-white shadow-[0_-5px_15px_-5px_rgba(0,0,0,0.05)]">
            <div className="flex justify-between items-center mb-4">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-xs">Tổng cộng</span>
              <span className="text-3xl font-black text-slate-800">{formatMoney(cartTotal)}</span>
            </div>

            {/* Quick Pay Methods */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <button onClick={() => { setPayMethod('CASH'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50">
                <Banknote className="w-5 h-5 mb-1 text-emerald-600" />
                <span className="text-xs font-bold">Tiền mặt</span>
                <span className="text-[9px] font-semibold text-slate-400">(F4)</span>
              </button>
              <button onClick={() => { setPayMethod('QR'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50">
                <QrCode className="w-5 h-5 mb-1 text-blue-600" />
                <span className="text-xs font-bold">Chuyển khoản</span>
              </button>
              <button onClick={() => { setPayMethod('CARD'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50">
                <CreditCard className="w-5 h-5 mb-1 text-purple-600" />
                <span className="text-xs font-bold">Thẻ NV</span>
              </button>
            </div>

            {/* Nút Thanh toán lớn */}
            <button
              onClick={() => { setPayMethod('CASH'); setShowPayment(true); }}
              disabled={cart.length === 0}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-lg shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:bg-slate-300 disabled:shadow-none transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Printer className="w-5 h-5" /> THANH TOÁN & IN BILL
              <span className="bg-blue-700 px-2 py-0.5 rounded text-xs ml-2">F9</span>
            </button>
          </div>
        </div>
      </main>

      {/* ==========================================
          MODAL: TÙY CHỌN MÓN (MODIFIERS)
      ========================================== */}
      {modifierItem && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">{modifierItem.name}</h3>
              <button onClick={() => setModifierItem(null)} className="hover:text-red-400 p-1 bg-slate-800 rounded-lg"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-5">
              {modifierItem.modifiers.map((modGroup, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{modGroup.group}</label>
                  <div className="flex flex-wrap gap-2">
                    {modGroup.options.map(opt => {
                      const isSelected = selectedModifiers[modGroup.group] === opt;
                      return (
                        <button
                          key={opt}
                          onClick={() => setSelectedModifiers(prev => ({ ...prev, [modGroup.group]: opt }))}
                          className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                            isSelected ? 'bg-blue-50 border-blue-600 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt} {isSelected && <Check className="w-4 h-4 inline ml-1" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <button onClick={handleConfirmModifiers} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-md transition">
                Xác nhận - {formatMoney(modifierItem.price)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: THANH TOÁN
      ========================================== */}
      {showPayment && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                {payMethod === 'CASH' ? <Banknote className="w-5 h-5 text-emerald-400"/> : payMethod === 'QR' ? <QrCode className="w-5 h-5 text-blue-400"/> : <CreditCard className="w-5 h-5 text-purple-400"/>}
                {payMethod === 'CASH' ? 'Thu Tiền Mặt' : payMethod === 'QR' ? 'Quét Mã QR' : 'Thẻ Nhân Viên'}
              </h3>
              <button onClick={() => setShowPayment(false)} className="hover:text-red-400 p-1 bg-slate-800 rounded-lg"><X className="w-5 h-5"/></button>
            </div>

            <div className="p-5">
              <div className="text-center mb-6">
                <div className="text-sm font-bold text-slate-500 uppercase mb-1">Cần thu</div>
                <div className="text-4xl font-black text-blue-700">{formatMoney(cartTotal)}</div>
              </div>

              {/* Tiền mặt */}
              {payMethod === 'CASH' && (
                <div className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Khách đưa</label>
                    <input
                      type="number"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-full text-right text-3xl font-black px-4 py-3 border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="0"
                      autoFocus
                    />
                  </div>
                  
                  {/* Gợi ý mệnh giá */}
                  <div className="grid grid-cols-4 gap-2">
                    {[50000, 100000, 200000, 500000].map(amount => (
                      <button key={amount} onClick={() => setCashReceived(amount.toString())} className="py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold text-slate-700 border border-slate-300 transition active:scale-95">
                        {amount / 1000}K
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setCashReceived(cartTotal.toString())} className="w-full py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-lg text-sm font-bold transition">
                    Khách đưa đủ tiền
                  </button>

                  {/* Tính thừa */}
                  {cashReceived !== '' && (
                    <div className={`p-3 rounded-xl flex justify-between items-center mt-2 ${changeAmount < 0 ? 'bg-red-50 text-red-700 border-2 border-red-200' : 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200'}`}>
                      <span className="font-bold text-sm uppercase">{changeAmount < 0 ? 'Còn thiếu' : 'Tiền thừa'}</span>
                      <span className="text-2xl font-black">{formatMoney(Math.abs(changeAmount))}</span>
                    </div>
                  )}
                </div>
              )}

              {/* QR */}
              {payMethod === 'QR' && (
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 animate-fadeIn">
                  <QrCode className="w-32 h-32 text-slate-800 mb-3" />
                  <p className="text-sm font-bold text-slate-700">Quét mã VietQR</p>
                  <p className="text-xs text-slate-500 mt-1">Vietcombank - HNM Kitchen</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2">
              <button onClick={() => setShowPayment(false)} className="px-6 py-3 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition">Hủy</button>
              <button 
                onClick={handleProcessPayment}
                disabled={payMethod === 'CASH' && Number(cashReceived) < cartTotal}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-5 h-5" /> HOÀN TẤT (F9)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
</file>

<file path="src/features/pos/PosTerminal.tsx">
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Users, CreditCard, QrCode, Banknote, Utensils } from 'lucide-react';

type Shift = "BREAKFAST" | "LUNCH" | "DINNER" | "NIGHT";
type PaymentMethod = "MEAL_CARD_SCAN" | "QR_TRANSFER" | "CASH" | "VOUCHER";
type CustomerType = "GUEST" | "EMPLOYEE";

export default function PosTerminal({
  cashierId = "00000000-0000-0000-0000-000000000000",
  shift = "LUNCH"
}: {
  cashierId?: string;
  shift?: Shift;
}) {
  const [customerType, setCustomerType] = useState<CustomerType>("GUEST");
  const [payment, setPayment] = useState<PaymentMethod>("CASH");
  const [counters, setCounters] = useState({ guest: 0, employee: 0 });
  const [scanBuffer, setScanBuffer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState({ text: '', type: '' });
  
  const inputRef = useRef<HTMLInputElement>(null);
  const PRICE = 40000; // Mức giá duy nhất theo thực tế
  const COMBO_ID = "11111111-2222-3333-4444-555555555555"; // Giả sử đây là ID của Suất 40k trong DB

  // Tự động focus vào ô quét thẻ
  useEffect(() => {
    const refocus = setInterval(() => {
      if (document.activeElement !== inputRef.current) inputRef.current?.focus();
    }, 500);
    return () => clearInterval(refocus);
  }, []);

  const submitTransaction = useCallback(
    async (cardRef?: string) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      setToastMsg({ text: '', type: '' });

      // Nếu là Nhân viên, mặc định thanh toán bằng thẻ (để đối soát lương)
      const finalPayment = customerType === "EMPLOYEE" ? "MEAL_CARD_SCAN" : payment;
      const amount = customerType === "EMPLOYEE" ? 0 : PRICE; // Nhân viên tạm tính 0đ trên POS, trừ vào lương sau

      // Cập nhật bộ đếm Optimistic UI
      setCounters(prev => ({
        ...prev,
        [customerType === "GUEST" ? "guest" : "employee"]: prev[customerType === "GUEST" ? "guest" : "employee"] + 1
      }));

      const { error } = await supabase.from("sales_transactions").insert({
        combo_id: COMBO_ID,
        shift: shift,
        payment_method: finalPayment,
        quantity: 1,
        total_gross_amount: amount,
        cashier_id: cashierId,
        card_ref: cardRef || (customerType === "EMPLOYEE" ? "EMP_SCAN" : null),
        // Ghi chú để phân biệt khách và nhân viên
        note: customerType === "EMPLOYEE" ? "Suất ăn nhân viên (Định mức ca)" : "Khách lẻ"
      });

      if (error) {
        // Rollback nếu lỗi
        setCounters(prev => ({
          ...prev,
          [customerType === "GUEST" ? "guest" : "employee"]: prev[customerType === "GUEST" ? "guest" : "employee"] - 1
        }));
        setToastMsg({ text: `Lỗi: ${error.message}`, type: 'error' });
      } else {
        setToastMsg({ 
          text: `Đã phát 1 suất ${customerType === "EMPLOYEE" ? "cho Nhân viên" : "Khách"} thành công!`, 
          type: 'success' 
        });
        setTimeout(() => setToastMsg({ text: '', type: '' }), 3000);
      }
      setIsSubmitting(false);
    },
    [customerType, payment, shift, cashierId, isSubmitting]
  );

  const handleScanKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const cardRef = scanBuffer.trim();
      if (cardRef.length >= 4) {
        submitTransaction(cardRef);
        setScanBuffer("");
      }
      return;
    }
    setScanBuffer((prev) => prev + e.key);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 select-none flex flex-col justify-center items-center">
      
      <div className="w-full max-w-4xl">
        {/* HEADER */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-3">
              🍚 QUẦY PHÁT CƠM
            </h1>
            <p className="text-slate-400 mt-1">Ca trực: {shift} | Nhân viên: Admin</p>
          </div>
          <div className="flex gap-4">
            <div className="text-right">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Khách lẻ</div>
              <div className="text-3xl font-black text-blue-400">{counters.guest}</div>
            </div>
            <div className="w-px bg-slate-700"></div>
            <div className="text-right">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Nhân viên</div>
              <div className="text-3xl font-black text-emerald-400">{counters.employee}</div>
            </div>
          </div>
        </div>

        {/* CHỌN ĐỐI TƯỢNG (KHÁCH / NHÂN VIÊN) */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => { setCustomerType("GUEST"); setPayment("CASH"); }}
            className={`p-4 rounded-xl border-2 transition flex items-center justify-center gap-3 font-bold text-lg
              ${customerType === "GUEST" ? "bg-blue-600 border-blue-400" : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"}`}
          >
            <Users size={24} /> KHÁCH LẺ (Thu tiền)
          </button>
          <button
            onClick={() => { setCustomerType("EMPLOYEE"); setPayment("MEAL_CARD_SCAN"); }}
            className={`p-4 rounded-xl border-2 transition flex items-center justify-center gap-3 font-bold text-lg
              ${customerType === "EMPLOYEE" ? "bg-emerald-600 border-emerald-400" : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"}`}
          >
            <User size={24} /> NHÂN VIÊN (Định mức ca)
          </button>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* CỘT TRÁI: THÔNG TIN SUẤT ĂN */}
          <div className="col-span-1 space-y-4">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <div className="text-slate-400 text-xs mb-2 uppercase tracking-wider">Suất ăn tiêu chuẩn</div>
              <div className="text-xl font-bold mb-1">Cơm Bữa Chính</div>
              <div className="text-emerald-400 font-semibold text-lg">40.000 đ</div>
            </div>

            {customerType === "EMPLOYEE" ? (
              <div className="bg-emerald-900/40 border border-emerald-500/50 rounded-xl p-4 text-center">
                <p className="text-emerald-400 font-bold mb-1">1 Suất / 1 Ca</p>
                <p className="text-xs text-emerald-200/70">Sẽ tự động trừ vào bảng lương cuối tháng</p>
              </div>
            ) : (
              <div className="bg-slate-800 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-3 uppercase tracking-wider">Hình thức thanh toán</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "CASH", label: "Tiền mặt", icon: <Banknote size={16}/> },
                    { id: "QR_TRANSFER", label: "Chuyển khoản", icon: <QrCode size={16}/> }
                  ].map(p => (
                    <button
                      key={p.id}
                      onClick={() => setPayment(p.id as PaymentMethod)}
                      className={`py-3 rounded-lg text-sm font-bold transition flex flex-col items-center justify-center gap-1
                        ${payment === p.id ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-400 hover:bg-slate-600"}`}
                    >
                      {p.icon} {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: QUÉT THẺ VÀ NÚT PHÁT */}
          <div className="col-span-2 space-y-4">
            {/* Ô QUÉT THẺ (Chỉ hiện khi là Nhân viên, hoặc hiện mờ để quẹt thẻ khách) */}
            <div className={`rounded-xl p-4 border-2 transition ${customerType === "EMPLOYEE" ? "bg-emerald-900/30 border-emerald-500" : "bg-slate-800 border-slate-600"}`}>
              <div className={`text-xs mb-2 font-semibold ${customerType === "EMPLOYEE" ? "text-emerald-400" : "text-slate-400"}`}>
                ⚡ QUẸT THẺ NHÂN VIÊN (Tự động Enter)
              </div>
              <input
                ref={inputRef}
                type="text"
                onKeyDown={handleScanKeyDown}
                className="w-full bg-transparent border-0 outline-none text-2xl font-mono placeholder:text-slate-600 text-white"
                placeholder="Quẹt thẻ tại đây..."
                autoFocus
              />
              {scanBuffer && (
                <div className="text-xs text-emerald-400 mt-1 font-mono">→ {scanBuffer}</div>
              )}
            </div>

            {/* NÚT PHÁT CƠM */}
            <button
              onClick={() => submitTransaction()}
              disabled={isSubmitting}
              className={`w-full h-40 rounded-2xl text-3xl font-black shadow-lg transition active:scale-95 disabled:opacity-50 flex flex-col items-center justify-center gap-2
                ${customerType === "EMPLOYEE" ? "bg-emerald-500 hover:bg-emerald-400 text-slate-900" : "bg-blue-600 hover:bg-blue-500 text-white"}`}
            >
              {isSubmitting ? "⏳ ĐANG LƯU..." : (
                <>
                  <Utensils size={40} />
                  PHÁT 1 SUẤT
                </>
              )}
            </button>
          </div>
        </div>

        {/* THÔNG BÁO */}
        {toastMsg.text && (
          <div className={`mt-6 p-4 rounded-xl text-center font-bold text-lg animate-pulse ${toastMsg.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
            {toastMsg.text}
          </div>
        )}

      </div>
    </div>
  );
}
</file>

<file path="src/features/pos-sync/PosAndKitchenHub.jsx">
import { useState } from 'react';
import { 
  RefreshCw, Wifi, WifiOff, Monitor, FileText, CheckCircle2, 
  Coffee, Utensils, ShoppingCart, Stethoscope, Store, Package, ChefHat, AlertTriangle
} from 'lucide-react';

const formatVND = (amount) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

const mockKitchenProgress = [
  { name: 'Cơm', current: 520, total: 700, color: 'bg-blue-500' },
  { name: 'Phở', current: 580, total: 700, color: 'bg-emerald-500' },
  { name: 'Bún chả', current: 310, total: 400, color: 'bg-amber-500' },
  { name: 'Cháo', current: 340, total: 400, color: 'bg-purple-500' },
];

const mockDevices = [
  // TẦNG 1
  { id: 'POS-T1-MART', name: 'Siêu thị Tiện ích T1', floor: 1, type: 'mart', status: 'online', revenue: 12500000, orders: 145, lastSync: '2 giây trước' },
  
  // TẦNG 2
  { id: 'POS-T2-01', name: 'POS Ẩm thực T2 - Máy 1', floor: 2, type: 'canteen', status: 'online', revenue: 4500000, orders: 80, lastSync: 'Vừa xong' },
  { id: 'POS-T2-02', name: 'POS Ẩm thực T2 - Máy 2', floor: 2, type: 'canteen', status: 'online', revenue: 3800000, orders: 70, lastSync: '1 giây trước' },
  { id: 'POS-T2-03', name: 'POS Ẩm thực T2 - Máy 3', floor: 2, type: 'canteen', status: 'offline', revenue: 0, orders: 0, lastSync: 'Queue: 5 bill' },
  { id: 'VEND-T2-01', name: 'Tủ nước tự động 1', floor: 2, type: 'vending', status: 'online', revenue: 1200000, orders: 60, lastSync: '5 giây trước', stock: 75, stockDetail: '150/200 chai' },
  { id: 'VEND-T2-02', name: 'Tủ nước tự động 2', floor: 2, type: 'vending', status: 'warning', revenue: 800000, orders: 40, lastSync: '10 giây trước', stock: 15, stockDetail: '30/200 chai' },

  // TẦNG 4
  { id: 'POS-T4-VIP', name: 'Phòng cơm Y Bác sỹ', floor: 4, type: 'vip', status: 'online', revenue: 5600000, orders: 50, lastSync: 'Vừa xong' },
  { id: 'POS-T4-CAFE', name: 'Quầy Cafe T4', floor: 4, type: 'canteen', status: 'online', revenue: 2800000, orders: 70, lastSync: 'Vừa xong' },
  { id: 'POS-T4-MART', name: 'Siêu thị Mini T4', floor: 4, type: 'mart', status: 'online', revenue: 8600000, orders: 110, lastSync: '3 giây trước' },
  { id: 'POS-T4-FOOD', name: 'Quầy Cơm/Phở/Chay T4', floor: 4, type: 'canteen', status: 'online', revenue: 4200000, orders: 95, lastSync: '1 giây trước' },
];

export default function PosAndKitchenHub() {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500);
  };

  const onlineCount = mockDevices.filter(d => d.status === 'online').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Trung tâm Điều phối Hầm B1 & POS</h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md"><Wifi size={14}/> 8 POS + 2 Tủ: {onlineCount}/10 Online</span>
          </p>
        </div>
        <button onClick={handleForceSync} disabled={isSyncing} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm disabled:opacity-70">
          <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /> 
          {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Toàn hệ thống'}
        </button>
      </div>

      {/* KHỐI 1: TIẾN ĐỘ BẾP TRUNG TÂM B1 */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <ChefHat className="text-orange-500" /> Tiến độ Sản xuất Bếp Trung tâm Hầm B1
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {mockKitchenProgress.map((item, idx) => {
            const percent = Math.round((item.current / item.total) * 100);
            return (
              <div key={idx}>
                <div className="flex justify-between items-end mb-2">
                  <span className="font-bold text-slate-700">{item.name}</span>
                  <span className="text-sm font-semibold text-slate-500">{item.current} / {item.total} suất</span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color} transition-all duration-500`} style={{ width: `${percent}%` }}></div>
                </div>
                <p className="text-right text-xs font-bold mt-1 text-slate-400">{percent}%</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* KHỐI 2: SƠ ĐỒ THIẾT BỊ THEO TẦNG */}
      <div className="space-y-8">
        {[1, 2, 4].map(floor => {
          const floorDevices = mockDevices.filter(d => d.floor === floor);
          return (
            <div key={floor}>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-slate-800 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold">{floor}</div>
                <h2 className="text-lg font-bold text-slate-800">Tầng {floor}</h2>
                <div className="flex-1 h-px bg-slate-200 ml-2"></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {floorDevices.map(device => <DeviceCard key={device.id} device={device} />)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DeviceCard({ device }) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  const getIcon = () => {
    switch (device.type) {
      case 'mart': return <ShoppingCart size={20} className="text-purple-600" />;
      case 'vending': return <Package size={20} className="text-orange-600" />;
      case 'vip': return <Stethoscope size={20} className="text-pink-600" />;
      default: return <Utensils size={20} className="text-blue-600" />;
    }
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-5 flex flex-col relative overflow-hidden transition hover:shadow-md ${isOffline ? 'border-red-200' : 'border-slate-200'}`}>
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isOnline ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-red-500'}`}></div>
      
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-lg ${isOffline ? 'bg-red-50' : 'bg-slate-50'}`}>{getIcon()}</div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">{device.name}</h3>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5">{device.id}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs mb-4">
        {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
        <span className={`font-medium ${isOnline ? 'text-slate-500' : 'text-red-500'}`}>{device.lastSync}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Doanh thu ca</p>
          <p className="font-bold text-slate-800 text-sm">{formatVND(device.revenue)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Đã bán</p>
          <p className="font-bold text-slate-800 text-sm">{device.orders} <span className="text-xs text-slate-400 font-normal">đơn</span></p>
        </div>
      </div>

      {device.type === 'vending' && (
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">Tồn kho: {device.stockDetail}</span>
            <span className={`font-bold ${isWarning ? 'text-red-600' : 'text-emerald-600'}`}>{device.stock}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className={`h-full ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${device.stock}%` }}></div>
          </div>
          {isWarning && (
            <button className="w-full mt-2 bg-red-50 text-red-600 border border-red-200 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition flex items-center justify-center gap-1">
              <AlertTriangle size={14} /> Cần nạp thêm nước
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 mt-auto pt-4 border-t border-slate-100">
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition" title="Mở màn hình POS">
          <Monitor size={16} />
          <span className="text-[10px] font-semibold">Mở POS</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 transition" title="Xem bill vừa bán">
          <FileText size={16} />
          <span className="text-[10px] font-semibold">Xem Bill</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition" title="Chốt ca (Z-Report)">
          <CheckCircle2 size={16} />
          <span className="text-[10px] font-semibold">Chốt ca</span>
        </button>
      </div>
    </div>
  );
}
</file>

<file path="src/features/pos-sync/PosSyncHub.jsx">
import { useState } from 'react';
import { 
  RefreshCw, Wifi, WifiOff, Monitor, Play, FileText, 
  RotateCcw, AlertTriangle, Coffee, Utensils, ShoppingCart, 
  Stethoscope, Truck, CheckCircle2, ChevronRight
} from 'lucide-react';

const formatVND = (amount) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

// ==========================================
// MOCK DATA THIẾT BỊ ĐIỂM BÁN
// ==========================================
const mockDevices = [
  // TẦNG 1
  { id: 'POS-T1-MART', name: 'Siêu thị Tiện ích T1', floor: 1, type: 'mart', status: 'online', revenue: 12500000, orders: 145, lastSync: '2 giây trước', timeBadge: 'all' },
  
  // TẦNG 2
  { id: 'POS-T2-CAFE', name: 'Quầy Cafe & Nước ép', floor: 2, type: 'canteen', status: 'online', revenue: 3400000, orders: 85, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'VEND-T2-01', name: 'Tủ nước tự động 1', floor: 2, type: 'vending', status: 'online', revenue: 1200000, orders: 60, lastSync: '5 giây trước', stock: 75, stockDetail: '150/200 chai', timeBadge: 'all' },
  { id: 'VEND-T2-02', name: 'Tủ nước tự động 2', floor: 2, type: 'vending', status: 'warning', revenue: 800000, orders: 40, lastSync: '10 giây trước', stock: 15, stockDetail: '30/200 chai', timeBadge: 'all' },
  { id: 'POS-T2-CHAO', name: 'Quầy Cháo', floor: 2, type: 'canteen', status: 'online', revenue: 2100000, orders: 42, lastSync: '1 giây trước', timeBadge: 'all' },
  { id: 'POS-T2-BUNCHA', name: 'Quầy Bún Chả', floor: 2, type: 'canteen', status: 'online', revenue: 4500000, orders: 90, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'POS-T2-COMPHO', name: 'Quầy Bún-Phở & Cơm', floor: 2, type: 'canteen', status: 'offline', revenue: 0, orders: 0, lastSync: 'Mất kết nối (Queue: 3)', timeBadge: 'partial' },

  // TẦNG 4
  { id: 'POS-T4-MART', name: 'Siêu thị Tiện ích T4', floor: 4, type: 'mart', status: 'online', revenue: 8600000, orders: 110, lastSync: '3 giây trước', timeBadge: 'all' },
  { id: 'POS-T4-CAFE', name: 'Quầy Cafe T4', floor: 4, type: 'canteen', status: 'online', revenue: 2800000, orders: 70, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'POS-T4-COM', name: 'Quầy Cơm thường T4', floor: 4, type: 'canteen', status: 'online', revenue: 0, orders: 120, lastSync: '1 giây trước', timeBadge: 'partial', transferInfo: { received: 350, remaining: 30 } },
  { id: 'POS-T4-VIP', name: 'Quầy Cơm VIP Y Bác sỹ', floor: 4, type: 'canteen', status: 'online', revenue: 5600000, orders: 50, lastSync: 'Vừa xong', timeBadge: 'partial' },
  { id: 'POS-T4-CHAY', name: 'Quầy Đồ ăn Chay', floor: 4, type: 'canteen', status: 'online', revenue: 1400000, orders: 35, lastSync: '2 giây trước', timeBadge: 'all' },
];

export default function PosSyncHub() {
  const [activeFloor, setActiveFloor] = useState('all');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500); // Giả lập đồng bộ 1.5s
  };

  const filteredDevices = activeFloor === 'all' 
    ? mockDevices 
    : mockDevices.filter(d => d.floor === Number(activeFloor));

  const onlineCount = mockDevices.filter(d => d.status === 'online').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            Trung tâm Điều phối Điểm bán
          </h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md"><Wifi size={14}/> WebSocket Server: Online</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleForceSync} 
            disabled={isSyncing}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm disabled:opacity-70"
          >
            <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /> 
            {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Tất cả'}
          </button>
        </div>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Thiết bị Online</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-black text-emerald-600">{onlineCount}</p>
            <p className="text-lg text-slate-400 font-medium mb-0.5">/ {mockDevices.length} máy</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Đơn đồng bộ hôm nay</p>
          <p className="text-3xl font-black text-slate-800">{mockDevices.reduce((sum, d) => sum + d.orders, 0).toLocaleString()} <span className="text-sm font-medium text-slate-500">đơn</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Cơm chuyển T2 ➔ T4</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-black text-blue-600">350</p>
            <p className="text-lg text-slate-400 font-medium mb-0.5">/ 400 suất</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-2 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Cảnh báo tủ nước</p>
          <p className="text-3xl font-black text-red-600">1 <span className="text-sm font-medium text-red-500">tủ sắp hết</span></p>
        </div>
      </div>

      {/* BỘ LỌC TẦNG */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {['all', '1', '2', '4'].map(floor => (
          <button
            key={floor}
            onClick={() => setActiveFloor(floor)}
            className={`px-5 py-2 rounded-lg text-sm font-bold transition ${
              activeFloor === floor 
                ? 'bg-slate-800 text-white shadow-md' 
                : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
            }`}
          >
            {floor === 'all' ? 'Tất cả' : `Tầng ${floor}`}
          </button>
        ))}
      </div>

      {/* LƯỚI THIẾT BỊ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredDevices.map(device => (
          <DeviceCard key={device.id} device={device} />
        ))}
      </div>
    </div>
  );
}

// Component Con: Card Thiết bị
function DeviceCard({ device }) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  // Icon theo loại quầy
  const getIcon = () => {
    switch (device.type) {
      case 'mart': return <ShoppingCart size={20} className="text-purple-600" />;
      case 'vending': return <Package size={20} className="text-orange-600" />;
      case 'canteen': return device.id.includes('VIP') ? <Stethoscope size={20} className="text-pink-600" /> : <Utensils size={20} className="text-blue-600" />;
      default: return <Monitor size={20} />;
    }
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-5 flex flex-col relative overflow-hidden transition hover:shadow-md ${isOffline ? 'border-red-200' : 'border-slate-200'}`}>
      {/* Thanh trạng thái bên trái */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isOnline ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-red-500'}`}></div>
      
      {/* Header Card */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-lg ${isOffline ? 'bg-red-50' : 'bg-slate-50'}`}>
            {getIcon()}
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">{device.name}</h3>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5">{device.id}</p>
          </div>
        </div>
        {/* Badge Khung giờ */}
        {device.timeBadge === 'partial' ? (
          <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">Trưa & Tối</span>
        ) : (
          <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">Cả ngày</span>
        )}
      </div>

      {/* Trạng thái Đồng bộ */}
      <div className="flex items-center gap-1.5 text-xs mb-4">
        {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
        <span className={`font-medium ${isOnline ? 'text-slate-500' : 'text-red-500'}`}>{device.lastSync}</span>
      </div>

      {/* Thông tin Doanh thu / Đơn hàng */}
      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Doanh thu ca</p>
          <p className="font-bold text-slate-800 text-sm">{formatVND(device.revenue)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Đã bán</p>
          <p className="font-bold text-slate-800 text-sm">{device.orders} <span className="text-xs text-slate-400 font-normal">đơn</span></p>
        </div>
      </div>

      {/* ĐẶC THÙ TỪNG LOẠI THIẾT BỊ */}
      {device.type === 'vending' && (
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">Tồn kho: {device.stockDetail}</span>
            <span className={`font-bold ${isWarning ? 'text-red-600' : 'text-emerald-600'}`}>{device.stock}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className={`h-full ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${device.stock}%` }}></div>
          </div>
          {isWarning && (
            <button className="w-full mt-2 bg-red-50 text-red-600 border border-red-200 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition flex items-center justify-center gap-1">
              <RotateCcw size={14} /> Lập phiếu nạp nước
            </button>
          )}
        </div>
      )}

      {device.transferInfo && (
        <div className="mb-4 bg-blue-50 border border-blue-100 p-3 rounded-xl">
          <div className="flex justify-between items-center mb-2 text-xs">
            <span className="text-blue-700 font-semibold">Đã nhận từ T2:</span>
            <span className="font-bold text-blue-800">{device.transferInfo.received} / 400 suất</span>
          </div>
          <div className="flex justify-between items-center mb-3 text-xs">
            <span className="text-blue-700 font-semibold">Còn lại tại quầy:</span>
            <span className="font-bold text-blue-800">{device.transferInfo.remaining} suất</span>
          </div>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1">
            <Truck size={14} /> Yêu cầu tiếp cơm từ T2
          </button>
        </div>
      )}

      {/* Nút thao tác nhanh */}
      <div className="grid grid-cols-3 gap-2 mt-auto pt-4 border-t border-slate-100">
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition" title="Mở màn hình POS">
          <Monitor size={16} />
          <span className="text-[10px] font-semibold">Mở POS</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 transition" title="Xem bill vừa bán">
          <FileText size={16} />
          <span className="text-[10px] font-semibold">Xem Bill</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition" title="Chốt ca (Z-Report)">
          <CheckCircle2 size={16} />
          <span className="text-[10px] font-semibold">Chốt ca</span>
        </button>
      </div>
    </div>
  );
}
</file>

<file path="src/features/qa/InspectionAndPenalty.jsx">
import { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, Search, Plus, Camera } from 'lucide-react';

const mockViolations = [
  { id: '1', employee: 'Trần Văn B', role: 'Đầu bếp chính', area: 'Hầm B1 - Kho thịt', errorType: 'Mất tem mác thực phẩm sống', rule: 'Quy tắc 01: 100% thực phẩm tươi sống phải có tem ngày nhập, ngày hết hạn.', penalty: 100000, time: '08:30', status: 'Đã xử lý' },
  { id: '2', employee: 'Lê Thị C', role: 'Thu ngân', area: 'Quầy Ẩm thực T2', errorType: 'Khu vực bán hàng bẩn, rác chưa đổ', rule: 'Quy tắc 05: Mặt bàn, khu vực quầy phải sạch sẽ, rác đổ cuối mỗi ca.', penalty: 50000, time: '11:45', status: 'Chờ xác nhận' },
  { id: '3', employee: 'Phạm Văn D', role: 'Tạp vụ', area: 'Kho khô', errorType: 'Sắp xếp hàng hóa lộn xộn', rule: 'Quy tắc 08: Hàng hóa phải xếp ngay ngắn, nguyên tắc FIFO (Nhập trước xuất trước).', penalty: 0, time: '14:15', status: 'Nhắc nhở' },
];

export default function InspectionAndPenalty() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-red-500" /> Nhật ký Kiểm tra & Xử phạt
          </h1>
          <p className="text-sm text-slate-500 mt-1">Ghi nhận vi phạm vệ sinh, tem mác thực phẩm, tác phong của nhân viên trong ca.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
          <Plus size={18} /> Lập Biên bản mới
        </button>
      </div>

      {/* 3 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số vi phạm hôm nay</p>
          <p className="text-3xl font-black text-slate-800">3 <span className="text-sm font-medium text-slate-500">vụ</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-amber-200 bg-amber-50">
          <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Camera size={14}/> Lỗi Hình ảnh / Tem mác</p>
          <p className="text-3xl font-black text-amber-600">2 <span className="text-sm font-medium text-amber-500">vụ</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Tổng tiền phạt dự kiến</p>
          <p className="text-3xl font-black text-red-600">150.000 đ</p>
        </div>
      </div>

      {/* BẢNG DANH SÁCH VI PHẠM */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
              <tr>
                <th className="p-4 w-48">Nhân viên / Khu vực</th>
                <th className="p-4 w-48">Lỗi vi phạm</th>
                <th className="p-4 w-72">Căn cứ theo Quy tắc</th>
                <th className="p-4 text-center">Giờ ghi nhận</th>
                <th className="p-4 text-right">Mức phạt</th>
                <th className="p-4 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {mockViolations.map(v => (
                <tr key={v.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{v.employee} <span className="text-xs font-normal text-slate-500">({v.role})</span></div>
                    <div className="text-xs text-blue-600 font-medium mt-1">{v.area}</div>
                  </td>
                  <td className="p-4 font-semibold text-red-600">{v.errorType}</td>
                  <td className="p-4 text-xs text-slate-500 italic bg-slate-50/50">{v.rule}</td>
                  <td className="p-4 text-center font-bold text-slate-700">{v.time}</td>
                  <td className="p-4 text-right font-black text-red-600">
                    {v.penalty > 0 ? `-${v.penalty.toLocaleString()} đ` : 'Nhắc nhở'}
                  </td>
                  <td className="p-4 text-center">
                    {v.status === 'Đã xử lý' ? <span className="text-emerald-600 text-xs font-bold">● Đã xử lý</span> :
                     v.status === 'Chờ xác nhận' ? <span className="text-amber-600 text-xs font-bold">● Chờ xác nhận</span> :
                     <span className="text-slate-500 text-xs font-bold">● Nhắc nhở</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL LẬP BIÊN BẢN */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Lập Biên bản Vi phạm</h2>
                <p className="text-slate-300 text-sm mt-1">Ghi nhận lỗi và áp dụng mức phạt theo quy định</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Nhân viên vi phạm</label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5">
                    <option>Trần Văn B (Đầu bếp)</option>
                    <option>Lê Thị C (Thu ngân)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khu vực xảy ra</label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5">
                    <option>Hầm B1 - Kho thịt</option>
                    <option>Hầm B1 - Khu sơ chế</option>
                    <option>Quầy Ẩm thực Tầng 2</option>
                    <option>Quầy Cơm Tầng 4</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Lỗi vi phạm (Theo bảng quy tắc)</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold text-red-600">
                  <option>Mất tem mác thực phẩm sống (Phạt 100.000đ)</option>
                  <option>Khu vực bán hàng bẩn (Phạt 50.000đ)</option>
                  <option>Không đội mũ, đeo khẩu trang (Phạt 50.000đ)</option>
                  <option>Sắp xếp kho lộn xộn (Nhắc nhở)</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Hình ảnh bằng chứng (Tùy chọn)</label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 bg-slate-50 hover:bg-slate-100 transition cursor-pointer">
                  <Camera size={32} className="mb-2" />
                  <span className="text-sm font-semibold">Bấm để tải ảnh lên hoặc Kéo thả ảnh</span>
                  <span className="text-xs mt-1">Hỗ trợ JPG, PNG (Tối đa 5MB)</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú thêm của Quản lý</label>
                <textarea rows="2" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Đã nhắc nhở và yêu cầu dán lại tem ngay lập tức..."></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">Hủy</button>
              <button className="px-6 py-2 text-sm font-bold text-white bg-red-600 rounded-lg">Lưu Biên bản</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/reports/PLReport.tsx">
import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function PLReport() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleCalculate() {
    setLoading(true);
    // Gọi hàm SQL tính P&L vừa tạo
    const { data: result, error } = await supabase.rpc('fn_close_daily_pl', { 
      p_date: reportDate 
    });
    
    if (error) {
      alert("Lỗi: " + error.message);
    } else {
      setData(result);
    }
    setLoading(false);
  }

  const isProfit = data && data.net_profit >= 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-4xl">
        
        {/* THANH ĐIỀU KHIỂN */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6 flex items-end gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1">Chọn ngày chốt sổ</label>
            <input 
              type="date" 
              value={reportDate} 
              onChange={e => setReportDate(e.target.value)}
              className="border border-slate-300 rounded-lg p-2.5 w-48"
            />
          </div>
          <button 
            onClick={handleCalculate} 
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg transition"
          >
            {loading ? 'Đang tính...' : '📊 Tính Lãi / Lỗ'}
          </button>
        </div>

        {/* KẾT QUẢ BÁO CÁO */}
        {!data ? (
          <div className="bg-white p-10 rounded-2xl text-center text-slate-400 border border-slate-200">
            Chọn ngày và bấm "Tính Lãi / Lỗ" để xem báo cáo P&L
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className={`p-6 text-white ${isProfit ? 'bg-emerald-600' : 'bg-red-600'}`}>
              <h2 className="text-xl font-bold mb-1">Báo cáo P&L ngày {reportDate}</h2>
              <div className="text-4xl font-black mt-4">
                {isProfit ? '+' : ''}{Number(data.net_profit).toLocaleString('vi-VN')} đ
              </div>
              <p className="opacity-90 mt-1">{isProfit ? 'Lợi nhuận ròng' : 'Thua lỗ'}</p>
            </div>

            <div className="p-6 grid grid-cols-2 gap-x-12 gap-y-4">
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Doanh thu (có VAT):</span>
                <span className="font-bold">{Number(data.gross_revenue).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Doanh thu thuần:</span>
                <span className="font-bold">{Number(data.net_revenue).toLocaleString('vi-VN')} đ</span>
              </div>

              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Chi phí Nguyên liệu:</span>
                <span className="font-bold text-red-500">-{Number(data.food_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Tỷ lệ Food Cost:</span>
                <span className={`font-bold ${data.food_cost_rate > 49 ? 'text-red-500' : 'text-emerald-500'}`}>
                  {Number(data.food_cost_rate).toFixed(1)}%
                </span>
              </div>

              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Chi phí Nhân công:</span>
                <span className="font-bold text-red-500">-{Number(data.labor_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Điện / Nước / Gas:</span>
                <span className="font-bold text-red-500">-{Number(data.utility_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              
              <div className="border-b pb-2 flex justify-between col-span-2">
                <span className="text-slate-600">Khấu hao thiết bị:</span>
                <span className="font-bold text-red-500">-{Number(data.depreciation).toLocaleString('vi-VN')} đ</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
</file>

<file path="src/features/simulation/SimulationDashboard.tsx">
import { useState, useMemo } from 'react';
import { simulateFoodCost, type SimulationInputs } from './simulationEngine';

export default function SimulationDashboard() {
  const [inputs, setInputs] = useState<SimulationInputs>({
    totalRevenue: 40000000,
    laborCost: 10000000,
    fixedOverhead: 5000000,
    targetFoodCostPercent: 35,
    items: [
      { id: 'PROTEIN', name: 'Thịt & Hải sản', baseCost: 6300000, deltaPercent: 0 },
      { id: 'PRODUCE', name: 'Rau củ quả', baseCost: 2520000, deltaPercent: 0 },
      { id: 'CARBS', name: 'Gạo & Tinh bột', baseCost: 2100000, deltaPercent: 0 },
      { id: 'PANTRY', name: 'Gia vị & Dầu ăn', baseCost: 1680000, deltaPercent: 0 },
      { id: 'PACKAGING', name: 'Bao bì & Tiêu hao', baseCost: 1400000, deltaPercent: 0 }
    ]
  });

  const result = useMemo(() => simulateFoodCost(inputs), [inputs]);

  const handleSliderChange = (id: string, val: number) => {
    setInputs(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === id ? { ...item, deltaPercent: val } : item)
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CỘT TRÁI: SLIDERS */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-800 mb-2">🎛 Giả lập Biến động Giá NVL</h2>
          <p className="text-sm text-slate-500 mb-6">Kéo thanh trượt để xem tác động tức thời</p>
          
          {inputs.items.map(item => (
            <div key={item.id} className="mb-6">
              <div className="flex justify-between mb-2">
                <span className="font-semibold text-slate-700">{item.name}</span>
                <span className={`font-bold px-2 py-0.5 rounded text-sm ${
                  item.deltaPercent > 0 ? 'bg-red-100 text-red-600' : 
                  item.deltaPercent < 0 ? 'bg-emerald-100 text-emerald-600' : 
                  'bg-slate-100 text-slate-500'
                }`}>
                  {item.deltaPercent > 0 ? '+' : ''}{item.deltaPercent}%
                </span>
              </div>
              <input 
                type="range" min="-30" max="50" step="1"
                value={item.deltaPercent}
                onChange={(e) => handleSliderChange(item.id, Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          ))}
        </div>

        {/* CỘT PHẢI: KẾT QUẢ */}
        <div className="space-y-6">
          <div className={`p-6 rounded-2xl shadow-sm border ${
            result.warningLevel === 'CRITICAL' ? 'bg-red-50 border-red-200' : 
            result.warningLevel === 'WARNING' ? 'bg-amber-50 border-amber-200' : 
            'bg-emerald-50 border-emerald-200'
          }`}>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-2 opacity-70">Tỷ lệ Food Cost Mô phỏng</h3>
            <div className="flex items-end gap-3">
              <div className={`text-5xl font-black ${
                result.warningLevel === 'CRITICAL' ? 'text-red-600' : 
                result.warningLevel === 'WARNING' ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {result.foodCostPercent}%
              </div>
              <div className="mb-2 font-medium opacity-60">/ Trần: {inputs.targetFoodCostPercent}%</div>
            </div>
            {result.warningLevel === 'CRITICAL' && <p className="mt-2 text-red-700 font-semibold text-sm">🚨 VƯỢT TRẦN!</p>}
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 border-b pb-2">Chi tiết Tài chính (Ngày)</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Doanh thu:</span>
                <span className="font-bold">{inputs.totalRevenue.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng chi phí NVL:</span>
                <span className="font-bold text-blue-600">{result.totalSimulatedFoodCost.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between pt-2 border-t font-bold text-base">
                <span>Lợi nhuận ròng:</span>
                <span className={result.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                  {result.netProfit.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/features/simulation/simulationEngine.ts">
// src/features/simulation/simulationEngine.ts

export type CategoryType = 'PROTEIN' | 'PRODUCE' | 'CARBS' | 'PANTRY' | 'PACKAGING';

export interface CategoryCostItem {
  id: CategoryType;
  name: string;
  baseCost: number;      
  deltaPercent: number;  
}

export interface SimulationInputs {
  items: CategoryCostItem[];
  totalRevenue: number;          
  laborCost: number;             
  fixedOverhead: number;         
  targetFoodCostPercent: number; 
}

export interface CategoryImpact {
  id: CategoryType;
  name: string;
  costDifference: number;     
  impactOnFoodCost: number;   
}

export interface SimulationResult {
  totalBaseFoodCost: number;
  totalSimulatedFoodCost: number;
  foodCostPercent: number;
  grossProfit: number;
  netProfit: number;
  netMarginPercent: number;
  warningLevel: 'SAFE' | 'WARNING' | 'CRITICAL';
  impacts: CategoryImpact[];
}

const safeRound = (value: number, decimals: number = 0): number => {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const simulateFoodCost = (inputs: SimulationInputs): SimulationResult => {
  const { items, totalRevenue, laborCost, fixedOverhead, targetFoodCostPercent } = inputs;

  const totalBaseFoodCost = items.reduce((sum, item) => sum + item.baseCost, 0);
  let totalSimulatedFoodCost = 0;
  const impacts: CategoryImpact[] = [];

  items.forEach((item) => {
    const simCost = item.baseCost * (1 + item.deltaPercent / 100);
    totalSimulatedFoodCost += simCost;
    const costDifference = simCost - item.baseCost;
    
    const impactOnFoodCost = totalRevenue > 0 ? (costDifference / totalRevenue) * 100 : 0;

    impacts.push({
      id: item.id,
      name: item.name,
      costDifference: safeRound(costDifference, 0),
      impactOnFoodCost: safeRound(impactOnFoodCost, 2),
    });
  });

  impacts.sort((a, b) => b.impactOnFoodCost - a.impactOnFoodCost);

  const foodCostPercent = totalRevenue > 0 ? (totalSimulatedFoodCost / totalRevenue) * 100 : 0;
  const grossProfit = totalRevenue - totalSimulatedFoodCost;
  const netProfit = grossProfit - laborCost - fixedOverhead;
  const netMarginPercent = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  let warningLevel: 'SAFE' | 'WARNING' | 'CRITICAL' = 'SAFE';
  if (foodCostPercent > targetFoodCostPercent) {
    warningLevel = 'CRITICAL';
  } else if (foodCostPercent > targetFoodCostPercent * 0.95) {
    warningLevel = 'WARNING';
  }

  return {
    totalBaseFoodCost: safeRound(totalBaseFoodCost, 0),
    totalSimulatedFoodCost: safeRound(totalSimulatedFoodCost, 0),
    foodCostPercent: safeRound(foodCostPercent, 2),
    grossProfit: safeRound(grossProfit, 0),
    netProfit: safeRound(netProfit, 0),
    netMarginPercent: safeRound(netMarginPercent, 2),
    warningLevel,
    impacts
  };
};
</file>

<file path="src/features/staff/StaffManager.tsx">
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function StaffManager() {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStaff();
  }, []);

  async function fetchStaff() {
    setLoading(true);
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('role_code', { ascending: true });
    if (data) setStaffList(data);
    setLoading(false);
  }

  // Tính tổng quỹ lương thực tế mỗi tháng
  const totalSalary = staffList.reduce((sum, staff) => sum + Number(staff.actual_salary), 0);

  // Hàm đổi màu theo từng phòng ban
  const getDeptColor = (dept: string) => {
    switch (dept) {
      case 'MANAGEMENT': return 'bg-purple-100 text-purple-700';
      case 'COOKING': return 'bg-orange-100 text-orange-700';
      case 'SERVING': return 'bg-blue-100 text-blue-700';
      case 'CLEANING': return 'bg-slate-200 text-slate-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-6xl space-y-6">
        
        {/* THẺ TỔNG QUAN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Tổng số nhân sự</p>
            <p className="text-4xl font-black text-slate-800">{staffList.length} <span className="text-lg text-slate-400 font-normal">người</span></p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Tổng quỹ lương / tháng</p>
            <p className="text-3xl font-bold text-emerald-600">{totalSalary.toLocaleString('vi-VN')} đ</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Đang làm việc</p>
            <p className="text-4xl font-black text-blue-600">
              {staffList.filter(s => s.status === 'ACTIVE').length} <span className="text-lg text-slate-400 font-normal">/ {staffList.length}</span>
            </p>
          </div>
        </div>

        {/* BẢNG DANH SÁCH NHÂN SỰ */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-800 text-white flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold">👥 Hồ sơ Nhân sự</h1>
              <p className="text-slate-300 text-sm mt-1">Phân quyền theo 9 vị trí vận hành bếp</p>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">Đang tải danh sách...</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-600 text-sm border-b">
                <tr>
                  <th className="p-4">Họ và tên</th>
                  <th className="p-4">Chức danh (Role)</th>
                  <th className="p-4">Bộ phận</th>
                  <th className="p-4 text-right">Lương cơ bản</th>
                  <th className="p-4 text-right">Lương thực tế</th>
                  <th className="p-4 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((staff) => (
                  <tr key={staff.user_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-800">{staff.full_name}</td>
                    <td className="p-4 text-sm font-mono text-slate-500">{staff.role_code}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${getDeptColor(staff.department_group)}`}>
                        {staff.department_group}
                      </span>
                    </td>
                    <td className="p-4 text-right text-slate-600">{Number(staff.base_salary).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(staff.actual_salary).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center">
                      {staff.status === 'ACTIVE' ? (
                        <span className="text-emerald-600 text-sm font-semibold">● Đang làm</span>
                      ) : (
                        <span className="text-red-500 text-sm font-semibold">● Nghỉ phép</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
</file>

<file path="src/features/supplier-management/supabaseClient.jsx">
// src/features/supplier-management/SupplierManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Plus, Search, Edit2, Trash2, X, Save,
  Building2, Phone, Mail, MapPin, Star, AlertCircle,
  CheckCircle, RefreshCw, Package, Truck, FileText,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

// ============================================================
// CONSTANTS
// ============================================================
const CATEGORIES = {
  FOOD: {
    label: 'Thực phẩm tươi',
    color: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    dot: 'bg-emerald-500',
    icon: Package,
  },
  BEVERAGE: {
    label: 'Nước ngọt',
    color: 'bg-blue-100 text-blue-700 border-blue-300',
    dot: 'bg-blue-500',
    icon: Truck,
  },
  GROCERY: {
    label: 'Tạp hóa',
    color: 'bg-amber-100 text-amber-700 border-amber-300',
    dot: 'bg-amber-500',
    icon: FileText,
  },
};

const EMPTY_FORM = {
  supplier_name: '',
  supplier_category: 'FOOD',
  phone: '',
  email: '',
  address: '',
  tax_code: '',
  contact_person: '',
  bank_account: '',
  bank_name: '',
  payment_term_days: 0,
  rating: 5,
  notes: '',
  is_active: true,
};

const INPUT_CLS =
  'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

// ============================================================
// SUB-COMPONENT
// ============================================================
const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function SupplierManager() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');

  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState(null);

  // ----------------------------------------------------------
  // Toast helper
  // ----------------------------------------------------------
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ----------------------------------------------------------
  // Fetch
  // ----------------------------------------------------------
  const fetchSuppliers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: sbError } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false });
      if (sbError) throw sbError;
      setSuppliers(data || []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách nhà cung cấp');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  // ESC đóng modal
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (showModal) closeModal();
        if (deleteTarget) setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal, deleteTarget]);

  // ----------------------------------------------------------
  // Derived data
  // ----------------------------------------------------------
  const filteredSuppliers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchCat =
        activeCategory === 'ALL' || s.supplier_category === activeCategory;
      if (!matchCat) return false;
      if (!term) return true;
      return (
        s.supplier_name?.toLowerCase().includes(term) ||
        s.phone?.toLowerCase().includes(term) ||
        s.contact_person?.toLowerCase().includes(term) ||
        s.email?.toLowerCase().includes(term)
      );
    });
  }, [suppliers, activeCategory, searchTerm]);

  const stats = useMemo(
    () => ({
      total: suppliers.length,
      active: suppliers.filter((s) => s.is_active).length,
      food: suppliers.filter((s) => s.supplier_category === 'FOOD').length,
      beverage: suppliers.filter((s) => s.supplier_category === 'BEVERAGE').length,
      grocery: suppliers.filter((s) => s.supplier_category === 'GROCERY').length,
    }),
    [suppliers]
  );

  // ----------------------------------------------------------
  // CRUD handlers
  // ----------------------------------------------------------
  const openAdd = () => {
    setEditingSupplier(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditingSupplier(s);
    setForm({
      ...EMPTY_FORM,
      ...s,
      payment_term_days: s.payment_term_days ?? 0,
      rating: s.rating ?? 5,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingSupplier(null);
    setForm(EMPTY_FORM);
  };

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSave = async () => {
    if (!form.supplier_name?.trim()) {
      showToast('Vui lòng nhập tên nhà cung cấp', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        supplier_name: form.supplier_name.trim(),
        supplier_category: form.supplier_category,
        phone: form.phone?.trim() || null,
        email: form.email?.trim() || null,
        address: form.address?.trim() || null,
        tax_code: form.tax_code?.trim() || null,
        contact_person: form.contact_person?.trim() || null,
        bank_account: form.bank_account?.trim() || null,
        bank_name: form.bank_name?.trim() || null,
        payment_term_days: Number(form.payment_term_days) || 0,
        rating: Number(form.rating) || 5,
        notes: form.notes?.trim() || null,
        is_active: !!form.is_active,
      };

      if (editingSupplier) {
        const { error: sbError } = await supabase
          .from('suppliers')
          .update(payload)
          .eq('supplier_id', editingSupplier.supplier_id);
        if (sbError) throw sbError;
        showToast('Cập nhật nhà cung cấp thành công');
      } else {
        const { error: sbError } = await supabase
          .from('suppliers')
          .insert([payload]);
        if (sbError) throw sbError;
        showToast('Thêm nhà cung cấp thành công');
      }
      setShowModal(false);
      setEditingSupplier(null);
      setForm(EMPTY_FORM);
      await fetchSuppliers();
    } catch (err) {
      showToast(err?.message || 'Lỗi khi lưu nhà cung cấp', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error: sbError } = await supabase
        .from('suppliers')
        .delete()
        .eq('supplier_id', deleteTarget.supplier_id);
      if (sbError) throw sbError;
      showToast('Đã xóa nhà cung cấp');
      setDeleteTarget(null);
      await fetchSuppliers();
    } catch (err) {
      showToast(err?.message || 'Lỗi khi xóa nhà cung cấp', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleActive = async (s) => {
    try {
      const { error: sbError } = await supabase
        .from('suppliers')
        .update({ is_active: !s.is_active })
        .eq('supplier_id', s.supplier_id);
      if (sbError) throw sbError;
      setSuppliers((prev) =>
        prev.map((x) =>
          x.supplier_id === s.supplier_id ? { ...x, is_active: !x.is_active } : x
        )
      );
    } catch (err) {
      showToast(err?.message || 'Lỗi cập nhật trạng thái', 'error');
    }
  };

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* ===== TOAST ===== */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-[70] flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl text-white text-sm font-medium ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5" />
          ) : (
            <CheckCircle className="w-5 h-5" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ===== HEADER ===== */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-7 h-7 text-blue-600" />
            Quản lý Nhà cung cấp
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Đối tác cung ứng thực phẩm & hàng hóa cho Bếp B1 — HNM KitchenOS
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchSuppliers}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Thêm NCC
          </button>
        </div>
      </div>

      {/* ===== STATS ===== */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Tổng NCC</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Đang hợp tác</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.active}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Thực phẩm tươi</span>
            <Package className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.food}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Nước ngọt</span>
            <Truck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.beverage}</div>
        </div>
      </div>

      {/* ===== FILTER BAR ===== */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên, SĐT, email, người liên hệ..."
              className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {['ALL', 'FOOD', 'BEVERAGE', 'GROCERY'].map((cat) => {
              const isActive = activeCategory === cat;
              const label =
                cat === 'ALL' ? `Tất cả (${stats.total})` : `${CATEGORIES[cat].label} (${stats[cat.toLowerCase()]})`;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
                    isActive
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ===== LIST ===== */}
      {loading ? (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Đang tải danh sách nhà cung cấp...</p>
        </div>
      ) : error ? (
        <div className="text-center py-20 bg-white rounded-xl border border-red-200">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchSuppliers}
            className="mt-3 px-4 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600"
          >
            Thử lại
          </button>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
          <Building2 className="w-14 h-14 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-semibold">
            {suppliers.length === 0
              ? 'Chưa có nhà cung cấp nào'
              : 'Không tìm thấy nhà cung cấp phù hợp'}
          </p>
          <p className="text-slate-400 text-sm mt-1">
            {suppliers.length === 0
              ? 'Nhấn "Thêm NCC" để bắt đầu tạo danh mục đối tác'
              : 'Thử xoá bộ lọc hoặc từ khoá tìm kiếm'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSuppliers.map((s) => {
            const cat = CATEGORIES[s.supplier_category] || CATEGORIES.FOOD;
            const CatIcon = cat.icon;
            return (
              <div
                key={s.supplier_id}
                className={`bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition ${
                  !s.is_active ? 'opacity-70' : ''
                }`}
              >
                {/* Header card */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-800 text-base truncate" title={s.supplier_name}>
                      {s.supplier_name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cat.color}`}
                    >
                      <CatIcon className="w-3 h-3" />
                      {cat.label}
                    </span>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition"
                      title="Sửa"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="space-y-1.5 text-sm text-slate-600 mb-3">
                  {s.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.phone}</span>
                    </div>
                  )}
                  {s.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.email}</span>
                    </div>
                  )}
                  {s.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate" title={s.address}>{s.address}</span>
                    </div>
                  )}
                  {s.contact_person && (
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.contact_person}</span>
                    </div>
                  )}
                </div>

                {/* Footer card */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-0.5" title={`${s.rating}/5 sao`}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i <= s.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => toggleActive(s)}
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                      s.is_active
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.is_active ? '● Đang hợp tác' : '○ Ngừng hợp tác'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===== MODAL THÊM / SỬA ===== */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl my-8">
            {/* Modal header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                {editingSupplier ? 'Chỉnh sửa nhà cung cấp' : 'Thêm nhà cung cấp mới'}
              </h2>
              <button
                onClick={closeModal}
                className="p-1.5 hover:bg-slate-100 rounded-md transition"
                disabled={saving}
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-4 max-h-[70vh] overflow-y-auto space-y-4">
              {/* Section 1: Thông tin cơ bản */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Tên nhà cung cấp" required>
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: Cty TNHH Thực phẩm Sạch"
                    value={form.supplier_name}
                    onChange={(e) => handleChange('supplier_name', e.target.value)}
                  />
                </Field>
                <Field label="Phân loại" required>
                  <select
                    className={INPUT_CLS}
                    value={form.supplier_category}
                    onChange={(e) => handleChange('supplier_category', e.target.value)}
                  >
                    {Object.entries(CATEGORIES).map(([key, c]) => (
                      <option key={key} value={key}>{c.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Số điện thoại">
                  <input
                    type="tel"
                    className={INPUT_CLS}
                    placeholder="VD: 0905.123.456"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    className={INPUT_CLS}
                    placeholder="VD: sales@ncc.vn"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                  />
                </Field>
              </div>

              {/* Section 2: Địa chỉ & Người liên hệ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Người liên hệ">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: Nguyễn Văn A"
                    value={form.contact_person}
                    onChange={(e) => handleChange('contact_person', e.target.value)}
                  />
                </Field>
                <Field label="Mã số thuế">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: 0401234567"
                    value={form.tax_code}
                    onChange={(e) => handleChange('tax_code', e.target.value)}
                  />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Địa chỉ">
                    <input
                      type="text"
                      className={INPUT_CLS}
                      placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP"
                      value={form.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                    />
                  </Field>
                </div>
              </div>

              {/* Section 3: Thanh toán */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="Số tài khoản">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: 0123456789"
                    value={form.bank_account}
                    onChange={(e) => handleChange('bank_account', e.target.value)}
                  />
                </Field>
                <Field label="Ngân hàng">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: Vietcombank CN Đà Nẵng"
                    value={form.bank_name}
                    onChange={(e) => handleChange('bank_name', e.target.value)}
                  />
                </Field>
                <Field label="Số ngày công nợ">
                  <input
                    type="number"
                    min="0"
                    className={INPUT_CLS}
                    value={form.payment_term_days}
                    onChange={(e) =>
                      handleChange('payment_term_days', e.target.value === '' ? 0 : Number(e.target.value))
                    }
                  />
                </Field>
              </div>

              {/* Section 4: Đánh giá & Trạng thái */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Đánh giá chất lượng">
                  <div className="flex items-center gap-1 h-[38px]">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleChange('rating', i)}
                        className="p-0.5 transition hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            i <= form.rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm text-slate-500 font-medium">
                      {form.rating}/5
                    </span>
                  </div>
                </Field>
                <Field label="Trạng thái">
                  <label className="flex items-center gap-2 h-[38px] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!!form.is_active}
                      onChange={(e) => handleChange('is_active', e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">
                      {form.is_active ? 'Đang hợp tác' : 'Ngừng hợp tác'}
                    </span>
                  </label>
                </Field>
              </div>

              {/* Section 5: Ghi chú */}
              <Field label="Ghi chú">
                <textarea
                  rows={3}
                  className={INPUT_CLS}
                  placeholder="VD: Chuyên cung cấp rau củ hữu cơ, giao hàng 5h sáng..."
                  value={form.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                />
              </Field>
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-2 p-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
              <button
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 shadow-sm transition"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {editingSupplier ? 'Cập nhật' : 'Thêm mới'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== MODAL XÁC NHẬN XÓA ===== */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-5">
              <div className="flex items-start gap-3">
                <div className="shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Xác nhận xóa nhà cung cấp
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Bạn có chắc muốn xóa{' '}
                    <strong className="text-slate-800">"{deleteTarget.supplier_name}"</strong>?
                    Hành động này không thể hoàn tác.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 pb-5">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50 shadow-sm transition"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Đang xóa...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Xóa
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/supplier-management/SupplierManager.jsx">
// src/features/supplier-management/SupplierManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Plus, Search, Edit2, Trash2, X, Save,
  Building2, Phone, Mail, MapPin, Star, AlertCircle,
  CheckCircle, RefreshCw, Package, Truck, FileText,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

// ============================================================
// CONSTANTS
// ============================================================
const CATEGORIES = {
  FOOD: {
    label: 'Thực phẩm tươi',
    color: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    icon: Package,
  },
  BEVERAGE: {
    label: 'Nước ngọt',
    color: 'bg-blue-100 text-blue-700 border-blue-300',
    icon: Truck,
  },
  GROCERY: {
    label: 'Tạp hóa',
    color: 'bg-amber-100 text-amber-700 border-amber-300',
    icon: FileText,
  },
};

const EMPTY_FORM = {
  supplier_name: '',
  supplier_category: 'FOOD',
  phone: '',
  email: '',
  address: '',
  tax_code: '',
  contact_person: '',
  bank_account: '',
  bank_name: '',
  payment_term_days: 0,
  rating: 5,
  notes: '',
  is_active: true,
};

const INPUT_CLS =
  'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

// ============================================================
// SUB-COMPONENT
// ============================================================
const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function SupplierManager() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');

  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchSuppliers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: sbError } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false });
      if (sbError) throw sbError;
      setSuppliers(data || []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách nhà cung cấp');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (showModal) closeModal();
        if (deleteTarget) setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal, deleteTarget]);

  const filteredSuppliers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchCat =
        activeCategory === 'ALL' || s.supplier_category === activeCategory;
      if (!matchCat) return false;
      if (!term) return true;
      return (
        s.supplier_name?.toLowerCase().includes(term) ||
        s.phone?.toLowerCase().includes(term) ||
        s.contact_person?.toLowerCase().includes(term) ||
        s.email?.toLowerCase().includes(term)
      );
    });
  }, [suppliers, activeCategory, searchTerm]);

  const stats = useMemo(
    () => ({
      total: suppliers.length,
      active: suppliers.filter((s) => s.is_active).length,
      food: suppliers.filter((s) => s.supplier_category === 'FOOD').length,
      beverage: suppliers.filter((s) => s.supplier_category === 'BEVERAGE').length,
      grocery: suppliers.filter((s) => s.supplier_category === 'GROCERY').length,
    }),
    [suppliers]
  );

  const openAdd = () => {
    setEditingSupplier(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditingSupplier(s);
    setForm({
      ...EMPTY_FORM,
      ...s,
      payment_term_days: s.payment_term_days ?? 0,
      rating: s.rating ?? 5,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingSupplier(null);
    setForm(EMPTY_FORM);
  };

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSave = async () => {
    if (!form.supplier_name?.trim()) {
      showToast('Vui lòng nhập tên nhà cung cấp', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        supplier_name: form.supplier_name.trim(),
        supplier_category: form.supplier_category,
        phone: form.phone?.trim() || null,
        email: form.email?.trim() || null,
        address: form.address?.trim() || null,
        tax_code: form.tax_code?.trim() || null,
        contact_person: form.contact_person?.trim() || null,
        bank_account: form.bank_account?.trim() || null,
        bank_name: form.bank_name?.trim() || null,
        payment_term_days: Number(form.payment_term_days) || 0,
        rating: Number(form.rating) || 5,
        notes: form.notes?.trim() || null,
        is_active: !!form.is_active,
      };

      if (editingSupplier) {
        const { error: sbError } = await supabase
          .from('suppliers')
          .update(payload)
          .eq('supplier_id', editingSupplier.supplier_id);
        if (sbError) throw sbError;
        showToast('Cập nhật nhà cung cấp thành công');
      } else {
        const { error: sbError } = await supabase
          .from('suppliers')
          .insert([payload]);
        if (sbError) throw sbError;
        showToast('Thêm nhà cung cấp thành công');
      }
      setShowModal(false);
      setEditingSupplier(null);
      setForm(EMPTY_FORM);
      await fetchSuppliers();
    } catch (err) {
      showToast(err?.message || 'Lỗi khi lưu nhà cung cấp', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error: sbError } = await supabase
        .from('suppliers')
        .delete()
        .eq('supplier_id', deleteTarget.supplier_id);
      if (sbError) throw sbError;
      showToast('Đã xóa nhà cung cấp');
      setDeleteTarget(null);
      await fetchSuppliers();
    } catch (err) {
      showToast(err?.message || 'Lỗi khi xóa nhà cung cấp', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleActive = async (s) => {
    try {
      const { error: sbError } = await supabase
        .from('suppliers')
        .update({ is_active: !s.is_active })
        .eq('supplier_id', s.supplier_id);
      if (sbError) throw sbError;
      setSuppliers((prev) =>
        prev.map((x) =>
          x.supplier_id === s.supplier_id ? { ...x, is_active: !x.is_active } : x
        )
      );
    } catch (err) {
      showToast(err?.message || 'Lỗi cập nhật trạng thái', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-[70] flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl text-white text-sm font-medium ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-7 h-7 text-blue-600" />
            Quản lý Nhà cung cấp
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Đối tác cung ứng thực phẩm & hàng hóa cho Bếp B1 — HNM KitchenOS
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchSuppliers}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Thêm NCC
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Tổng NCC</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Đang hợp tác</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.active}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Thực phẩm tươi</span>
            <Package className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.food}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Nước ngọt</span>
            <Truck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{stats.beverage}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên, SĐT, email, người liên hệ..."
              className="w-full pl-10 pr-10 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {['ALL', 'FOOD', 'BEVERAGE', 'GROCERY'].map((cat) => {
              const isActive = activeCategory === cat;
              const label =
                cat === 'ALL'
                  ? `Tất cả (${stats.total})`
                  : `${CATEGORIES[cat].label} (${stats[cat.toLowerCase()]})`;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
                    isActive
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Đang tải danh sách nhà cung cấp...</p>
        </div>
      ) : error ? (
        <div className="text-center py-20 bg-white rounded-xl border border-red-200">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchSuppliers}
            className="mt-3 px-4 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600"
          >
            Thử lại
          </button>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
          <Building2 className="w-14 h-14 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-semibold">
            {suppliers.length === 0 ? 'Chưa có nhà cung cấp nào' : 'Không tìm thấy nhà cung cấp phù hợp'}
          </p>
          <p className="text-slate-400 text-sm mt-1">
            {suppliers.length === 0
              ? 'Nhấn "Thêm NCC" để bắt đầu tạo danh mục đối tác'
              : 'Thử xoá bộ lọc hoặc từ khoá tìm kiếm'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSuppliers.map((s) => {
            const cat = CATEGORIES[s.supplier_category] || CATEGORIES.FOOD;
            const CatIcon = cat.icon;
            return (
              <div
                key={s.supplier_id}
                className={`bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition ${
                  !s.is_active ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-800 text-base truncate" title={s.supplier_name}>
                      {s.supplier_name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cat.color}`}
                    >
                      <CatIcon className="w-3 h-3" />
                      {cat.label}
                    </span>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition"
                      title="Sửa"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm text-slate-600 mb-3">
                  {s.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.phone}</span>
                    </div>
                  )}
                  {s.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.email}</span>
                    </div>
                  )}
                  {s.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate" title={s.address}>{s.address}</span>
                    </div>
                  )}
                  {s.contact_person && (
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.contact_person}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-0.5" title={`${s.rating}/5 sao`}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i <= s.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => toggleActive(s)}
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                      s.is_active
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.is_active ? '● Đang hợp tác' : '○ Ngừng hợp tác'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl my-8">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                {editingSupplier ? 'Chỉnh sửa nhà cung cấp' : 'Thêm nhà cung cấp mới'}
              </h2>
              <button
                onClick={closeModal}
                className="p-1.5 hover:bg-slate-100 rounded-md transition"
                disabled={saving}
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-4 max-h-[70vh] overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Tên nhà cung cấp" required>
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: Cty TNHH Thực phẩm Sạch"
                    value={form.supplier_name}
                    onChange={(e) => handleChange('supplier_name', e.target.value)}
                  />
                </Field>
                <Field label="Phân loại" required>
                  <select
                    className={INPUT_CLS}
                    value={form.supplier_category}
                    onChange={(e) => handleChange('supplier_category', e.target.value)}
                  >
                    {Object.entries(CATEGORIES).map(([key, c]) => (
                      <option key={key} value={key}>{c.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Số điện thoại">
                  <input
                    type="tel"
                    className={INPUT_CLS}
                    placeholder="VD: 0905.123.456"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    className={INPUT_CLS}
                    placeholder="VD: sales@ncc.vn"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Người liên hệ">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: Nguyễn Văn A"
                    value={form.contact_person}
                    onChange={(e) => handleChange('contact_person', e.target.value)}
                  />
                </Field>
                <Field label="Mã số thuế">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: 0401234567"
                    value={form.tax_code}
                    onChange={(e) => handleChange('tax_code', e.target.value)}
                  />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Địa chỉ">
                    <input
                      type="text"
                      className={INPUT_CLS}
                      placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP"
                      value={form.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                    />
                  </Field>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="Số tài khoản">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: 0123456789"
                    value={form.bank_account}
                    onChange={(e) => handleChange('bank_account', e.target.value)}
                  />
                </Field>
                <Field label="Ngân hàng">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="VD: Vietcombank CN Đà Nẵng"
                    value={form.bank_name}
                    onChange={(e) => handleChange('bank_name', e.target.value)}
                  />
                </Field>
                <Field label="Số ngày công nợ">
                  <input
                    type="number"
                    min="0"
                    className={INPUT_CLS}
                    value={form.payment_term_days}
                    onChange={(e) =>
                      handleChange('payment_term_days', e.target.value === '' ? 0 : Number(e.target.value))
                    }
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Đánh giá chất lượng">
                  <div className="flex items-center gap-1 h-[38px]">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleChange('rating', i)}
                        className="p-0.5 transition hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            i <= form.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm text-slate-500 font-medium">{form.rating}/5</span>
                  </div>
                </Field>
                <Field label="Trạng thái">
                  <label className="flex items-center gap-2 h-[38px] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!!form.is_active}
                      onChange={(e) => handleChange('is_active', e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">
                      {form.is_active ? 'Đang hợp tác' : 'Ngừng hợp tác'}
                    </span>
                  </label>
                </Field>
              </div>

              <Field label="Ghi chú">
                <textarea
                  rows={3}
                  className={INPUT_CLS}
                  placeholder="VD: Chuyên cung cấp rau củ hữu cơ, giao hàng 5h sáng..."
                  value={form.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                />
              </Field>
            </div>

            <div className="flex justify-end gap-2 p-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
              <button
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 shadow-sm transition"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {editingSupplier ? 'Cập nhật' : 'Thêm mới'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-5">
              <div className="flex items-start gap-3">
                <div className="shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Xác nhận xóa nhà cung cấp</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Bạn có chắc muốn xóa{' '}
                    <strong className="text-slate-800">"{deleteTarget.supplier_name}"</strong>?
                    Hành động này không thể hoàn tác.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 pb-5">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50 shadow-sm transition"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Đang xóa...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Xóa
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
</file>

<file path="src/features/warehouse/WarehouseManager.tsx">
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function WarehouseManager() {
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Trạng thái form nhập kho
  const [selectedIng, setSelectedIng] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('0');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchIngredients();
  }, []);

  async function fetchIngredients() {
    setLoading(true);
    const { data } = await supabase.from('ingredients').select('*').order('item_name');
    if (data) {
      setIngredients(data);
      if (data.length > 0) {
        setSelectedIng(data[0].ingredient_id);
        setUnitPrice(data[0].standard_price.toString());
      }
    }
    setLoading(false);
  }

  // Khi chọn nguyên liệu khác, tự động điền giá cũ vào ô đơn giá
  const handleIngredientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedIng(id);
    const ing = ingredients.find(i => i.ingredient_id === id);
    if (ing) setUnitPrice(ing.standard_price.toString());
  };

  // Xử lý lưu phiếu nhập kho
  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedIng) return;
    setIsSubmitting(true);

    const totalCost = Number(quantity) * Number(unitPrice);

    try {
      // 1. Tạo phiếu nhập kho tổng
      const { data: txnData, error: txnError } = await supabase
        .from('warehouse_transactions')
        .insert({
          type: 'IN_PURCHASE',
          total_cost: totalCost,
          kcs_status: 'PASSED'
        })
        .select()
        .single();

      if (txnError) throw txnError;

      // 2. Thêm chi tiết phiếu nhập (món gì, số lượng bao nhiêu, giá bao nhiêu)
      const { error: lineError } = await supabase
        .from('warehouse_transaction_lines')
        .insert({
          txn_id: txnData.txn_id,
          ingredient_id: selectedIng,
          quantity: Number(quantity),
          unit_price: Number(unitPrice)
        });

      if (lineError) throw lineError;

      // 3. CẬP NHẬT GIÁ MỚI NHẤT VÀO DANH MỤC NGUYÊN LIỆU
      // (Để các món ăn tự động tính lại giá vốn theo giá thực tế vừa mua)
      await supabase
        .from('ingredients')
        .update({ standard_price: Number(unitPrice) })
        .eq('ingredient_id', selectedIng);

      alert(`Đã nhập ${quantity} kg thành công! Đã cập nhật đơn giá mới.`);
      fetchIngredients(); // Load lại danh sách
      
    } catch (error: any) {
      alert("Lỗi: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-4xl space-y-6">
        
        {/* FORM NHẬP KHO */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 bg-blue-600 text-white">
            <h1 className="text-2xl font-bold">📦 Nhập kho Nguyên vật liệu</h1>
            <p className="text-blue-100 text-sm mt-1">Cập nhật số lượng và giá mua thực tế từ nhà cung cấp</p>
          </div>
          
          <form onSubmit={handleImport} className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-1">
              <label className="text-sm font-medium text-slate-700 block mb-1">Nguyên liệu</label>
              <select value={selectedIng} onChange={handleIngredientChange} className="w-full border border-slate-300 rounded-lg p-2.5">
                {ingredients.map(i => (
                  <option key={i.ingredient_id} value={i.ingredient_id}>{i.item_name} ({i.unit})</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Số lượng nhập</label>
              <input type="number" step="0.1" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5" required />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Đơn giá (VNĐ/đvị)</label>
              <input type="number" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5" required />
            </div>

            <div>
              <button type="submit" disabled={isSubmitting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg transition">
                {isSubmitting ? 'Đang lưu...' : 'Xác nhận Nhập'}
              </button>
            </div>
          </form>
        </div>

        {/* DANH SÁCH NGUYÊN LIỆU HIỆN TẠI */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-bold text-slate-800">Danh mục Nguyên liệu & Giá hiện tại</h2>
          </div>
          {loading ? <div className="p-6 text-center">Đang tải...</div> : (
            <table className="w-full text-left">
              <thead className="bg-white text-slate-500 text-sm border-b">
                <tr>
                  <th className="p-4">Mã NVL</th>
                  <th className="p-4">Tên nguyên liệu</th>
                  <th className="p-4 text-right">Giá nhập hiện tại</th>
                  <th className="p-4 text-center">Đơn vị</th>
                  <th className="p-4 text-center">Tỷ lệ thu hồi</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ing) => (
                  <tr key={ing.ingredient_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4 text-xs font-mono text-slate-400">{ing.item_code}</td>
                    <td className="p-4 font-semibold text-slate-800">{ing.item_name}</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(ing.standard_price).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center text-slate-500">{ing.unit}</td>
                    <td className="p-4 text-center text-slate-500">{(ing.standard_yield_rate * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  );
}
</file>

<file path="src/features/Placeholder.jsx">
import { Construction } from 'lucide-react';

export default function Placeholder() {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] text-center">
      <div className="bg-amber-100 p-6 rounded-full mb-6">
        <Construction size={64} className="text-amber-600" />
      </div>
      <h1 className="text-3xl font-bold text-slate-800 mb-2">Tính năng đang phát triển</h1>
      <p className="text-slate-500 max-w-md">
        Phân hệ này đang được lập trình. Vui lòng quay lại sau hoặc chọn một mục khác trên thanh Menu bên trái.
      </p>
    </div>
  );
}
</file>

<file path="src/layouts/MainLayout.tsx">
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ErrorBoundary from '../components/ErrorBoundary';

export default function MainLayout() {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 p-6 overflow-y-auto">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
</file>

<file path="src/lib/supabase.ts">
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
</file>

<file path="src/App.css">
.counter {
  font-size: 16px;
  padding: 5px 10px;
  border-radius: 5px;
  color: var(--accent);
  background: var(--accent-bg);
  border: 2px solid transparent;
  transition: border-color 0.3s;
  margin-bottom: 24px;

  &:hover {
    border-color: var(--accent-border);
  }
  &:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

.hero {
  position: relative;

  .base,
  .framework,
  .vite {
    inset-inline: 0;
    margin: 0 auto;
  }

  .base {
    width: 170px;
    position: relative;
    z-index: 0;
  }

  .framework,
  .vite {
    position: absolute;
  }

  .framework {
    z-index: 1;
    top: 34px;
    height: 28px;
    transform: perspective(2000px) rotateZ(300deg) rotateX(44deg) rotateY(39deg)
      scale(1.4);
  }

  .vite {
    z-index: 0;
    top: 107px;
    height: 26px;
    width: auto;
    transform: perspective(2000px) rotateZ(300deg) rotateX(40deg) rotateY(39deg)
      scale(0.8);
  }
}

#center {
  display: flex;
  flex-direction: column;
  gap: 25px;
  place-content: center;
  place-items: center;
  flex-grow: 1;

  @media (max-width: 1024px) {
    padding: 32px 20px 24px;
    gap: 18px;
  }
}

#next-steps {
  display: flex;
  border-top: 1px solid var(--border);
  text-align: left;

  & > div {
    flex: 1 1 0;
    padding: 32px;
    @media (max-width: 1024px) {
      padding: 24px 20px;
    }
  }

  .icon {
    margin-bottom: 16px;
    width: 22px;
    height: 22px;
  }

  @media (max-width: 1024px) {
    flex-direction: column;
    text-align: center;
  }
}

#docs {
  border-right: 1px solid var(--border);

  @media (max-width: 1024px) {
    border-right: none;
    border-bottom: 1px solid var(--border);
  }
}

#next-steps ul {
  list-style: none;
  padding: 0;
  display: flex;
  gap: 8px;
  margin: 32px 0 0;

  .logo {
    height: 18px;
  }

  a {
    color: var(--text-h);
    font-size: 16px;
    border-radius: 6px;
    background: var(--social-bg);
    display: flex;
    padding: 6px 12px;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    transition: box-shadow 0.3s;

    &:hover {
      box-shadow: var(--shadow);
    }
    .button-icon {
      height: 18px;
      width: 18px;
    }
  }

  @media (max-width: 1024px) {
    margin-top: 20px;
    flex-wrap: wrap;
    justify-content: center;

    li {
      flex: 1 1 calc(50% - 8px);
    }

    a {
      width: 100%;
      justify-content: center;
      box-sizing: border-box;
    }
  }
}

#spacer {
  height: 88px;
  border-top: 1px solid var(--border);
  @media (max-width: 1024px) {
    height: 48px;
  }
}

.ticks {
  position: relative;
  width: 100%;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: -4.5px;
    border: 5px solid transparent;
  }

  &::before {
    left: 0;
    border-left-color: var(--border);
  }
  &::after {
    right: 0;
    border-right-color: var(--border);
  }
}
</file>

<file path="src/App.tsx">
// src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import ErrorBoundary from './components/ErrorBoundary';
import MainLayout from './layouts/MainLayout';

// ===== Các trang đã hoàn thiện =====
import ExecutiveDashboard from './features/dashboard/ExecutiveDashboard';
import PosTerminal from './features/pos/PosTerminal'; 
import Floor2POSScreen from './features/pos/Floor2POSScreen';
import PosAndKitchenHub from './features/pos-sync/PosAndKitchenHub';
import ClinicalMealsManager from './features/clinical-meals/ClinicalMealsManager';
import FinanceControlSuite from './features/finance/FinanceControlSuite';
import InspectionAndPenalty from './features/qa/InspectionAndPenalty';
import DocumentManager from './features/documents/DocumentManager';
import PayrollManager from './features/payroll/PayrollManager';
import AttendanceManager from './features/attendance/AttendanceManager';
import InventoryProcurementSuite from './features/inventory/InventoryProcurementSuite';
import StaffManager from './features/staff/StaffManager'; 
import DishBOManager from './features/dishes/DishBOManager';

// ===== MÀN HÌNH MỚI: KẾ HOẠCH THỰC ĐƠN & COST CONTROL =====
import MenuOptimizationModule from './features/menu-plan/MenuOptimizationModule';

const Placeholder = () => (
  <div className="flex items-center justify-center h-full min-h-[60vh] p-10">
    <div className="text-center">
      <h2 className="text-xl font-semibold text-slate-700">Tính năng đang phát triển</h2>
      <p className="text-slate-500 mt-2 text-sm">Vui lòng quay lại sau.</p>
    </div>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            {/* I. BÁN HÀNG & ĐIỂM BÁN */}
            <Route index element={<ExecutiveDashboard />} />
            <Route path="/pos-sync-hub" element={<PosAndKitchenHub />} />
            <Route path="/pos-mart" element={<PosTerminal />} />
            <Route path="/pos-t4" element={<PosTerminal />} />
            <Route path="/pos-canteen" element={<Floor2POSScreen />} />

            {/* II. DANH MỤC & ĐỊNH MỨC */}
            <Route path="/products" element={<Placeholder />} />
            <Route path="/dishes" element={<DishBOManager />} />
            <Route path="/drinks" element={<Placeholder />} />
            
            {/* CẬP NHẬT ROUTE NÀY - KẾ HOẠCH THỰC ĐƠN */}
            <Route path="/menu-plan" element={<MenuOptimizationModule />} />

            {/* III. BẾP B1 & DINH DƯỠNG */}
            <Route path="/b1-routing" element={<Placeholder />} />
            <Route path="/clinical-meals" element={<ClinicalMealsManager />} />
            <Route path="/waste" element={<Placeholder />} />

            {/* IV & V. QUẢN TRỊ KHO, THU MUA, NCC */}
            <Route path="/suppliers" element={<InventoryProcurementSuite />} />
            <Route path="/pricing" element={<InventoryProcurementSuite />} />
            <Route path="/po" element={<InventoryProcurementSuite />} />
            <Route path="/inventory" element={<InventoryProcurementSuite />} />
            <Route path="/import" element={<InventoryProcurementSuite />} />
            <Route path="/export" element={<InventoryProcurementSuite />} />
            <Route path="/stocktake" element={<InventoryProcurementSuite />} />
            <Route path="/expiry" element={<InventoryProcurementSuite />} />

            {/* VI. TÀI CHÍNH & KIỂM SOÁT */}
            <Route path="/finance" element={<FinanceControlSuite />} />
            <Route path="/debt" element={<Placeholder />} />

            {/* VII. HỆ THỐNG & TỔ CHỨC */}
            <Route path="/attendance" element={<AttendanceManager />} />
            <Route path="/payroll" element={<PayrollManager />} />
            <Route path="/staff" element={<StaffManager />} />

            {/* VIII. QUẢN LÝ CA & KIỂM TRA */}
            <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
            <Route path="/documents" element={<DocumentManager />} />

            <Route path="*" element={<Placeholder />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
</file>

<file path="src/index.css">
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom Scrollbar cho Sidebar */
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #334155; /* Slate 700 */
  border-radius: 4px;
}
.custom-scrollbar:hover::-webkit-scrollbar-thumb {
  background: #475569; /* Slate 600 */
}
</file>

<file path="src/main.tsx">
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
</file>

<file path=".gitignore">
# ═══════════════════════════════════════════
# BẢO MẬT - KHÔNG ĐƯỢC XÓA
# ═══════════════════════════════════════════
.env
.env.local
.env.*.local
hnm-secrets.txt
</file>

<file path="eslint.config.js">
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
])
</file>

<file path="git">

</file>

<file path="index.html">
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>hnm-kitchenos</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
</file>

<file path="package.json">
{
  "name": "hnm-kitchenos",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.118.0",
    "@tanstack/react-query": "^5.105.0",
    "clsx": "^2.1.1",
    "lucide-react": "^1.66.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-router-dom": "^7.18.5",
    "recharts": "^3.10.1",
    "sonner": "^2.0.8",
    "tailwind-merge": "^3.7.0"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@types/node": "^24.19.2",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.1.2",
    "autoprefixer": "^10.6.2",
    "eslint": "^10.13.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.7",
    "globals": "^17.13.0",
    "postcss": "^8.5.32",
    "tailwindcss": "^3.4.19",
    "typescript": "~6.0.3",
    "typescript-eslint": "^8.71.2",
    "vite": "^8.3.4"
  }
}
</file>

<file path="postcss.config.js">
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
</file>

<file path="README.md">
# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
</file>

<file path="tailwind.config.js">
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
</file>

<file path="tsconfig.app.json">
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
</file>

<file path="tsconfig.json">
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
</file>

<file path="tsconfig.node.json">
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "module": "nodenext",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
</file>

<file path="vite.config.ts">
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
})
</file>

</files>
````

## File: tailwind.config.js
````javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
````

## File: tsconfig.app.json
````json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
````

## File: tsconfig.json
````json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
````

## File: tsconfig.node.json
````json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "module": "nodenext",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
````

## File: vite.config.ts
````typescript
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
})
````
