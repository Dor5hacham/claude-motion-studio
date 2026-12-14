/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Motion Canvas project: registers the explainer scene; render settings are in project.meta.
import {makeProject} from '@motion-canvas/core';
import explainer from './scenes/explainer?scene';

export default makeProject({
  scenes: [explainer],
});
