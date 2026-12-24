function getSpineSize(spine) {
  const offset = new SPINE.Vector2();
  const size = new SPINE.Vector2();
  spine.update(0);
  spine.skeleton.getBounds(offset, size);

  return {
    x: offset.x,
    y: offset.y,
    width: size.x,
    height: size.y,
  };
}

function getSlotSize(slot) {
  if (!slot) return null;

  const attachment = slot.getAttachment();
  if (!attachment) return null;

  // региональная картинка (стандартный случай)
  if (attachment instanceof SPINE.RegionAttachment) {
    return {
      width: attachment.width * slot.bone.scaleX,
      height: attachment.height * slot.bone.scaleY,
    };
  }

  //todo:?
  // меш — считаем по его UV/вершинам
  // if (attachment instanceof SPINE.MeshAttachment) {
  // }

  // bounding box (полигон)
  if (attachment instanceof SPINE.BoundingBoxAttachment) {
    const {vertices} = attachment;

    let minX = Infinity,
      minY = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity;

    for (let i = 0; i < vertices.length; i += 2) {
      const x = vertices[i];
      const y = vertices[i + 1];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }

    return {width: maxX - minX, height: maxY - minY};
  }

  return null;
}

function getWorldVertices(attachment, slot) {
  if (!attachment || !slot) return null;
  if (!attachment.vertices) return null;

  const verts = attachment.vertices; // Float32Array
  const bone = slot.bone.pose;

  const a = bone.a,
    b = bone.b,
    c = bone.c,
    d = bone.d;
  const worldX = bone.worldX,
    worldY = bone.worldY;

  const out = new Float32Array(verts.length); // плотный массив, без дыр

  for (let i = 0; i < verts.length; i += 2) {
    const x = verts[i];
    const y = verts[i + 1];

    out[i] = a * x + b * y + worldX;
    out[i + 1] = c * x + d * y + worldY;
  }

  return out;
}

function getSlotBounds(slot) {
  if (!slot) return null;

  const attachment = slot.appliedPose.attachment;
  if (!attachment) return null;

  const bone = slot.bone.pose;

  let local = {x: 0, y: 0, width: 0, height: 0};
  let world = {x: 0, y: 0, width: 0, height: 0};

  if (attachment instanceof SPINE.RegionAttachment) {
    // Обычная картинка / регион
    const w = attachment.width * attachment.scaleX * bone.scaleX;
    const h = attachment.height * attachment.scaleY * bone.scaleY;

    local.x = attachment.x || 0;
    local.y = attachment.y || 0;
    local.width = w;
    local.height = h;

    // Центр в мировых координатах
    const lx = local.x;
    const ly = local.y;
    world.x = bone.worldX + lx * bone.a + ly * bone.c;
    world.y = bone.worldY + lx * bone.b + ly * bone.d;
    world.width = Math.abs(w); // для AABB берём положительные размеры
    world.height = Math.abs(h);
  } else if (attachment instanceof SPINE.MeshAttachment || attachment instanceof SPINE.BoundingBoxAttachment) {
    // Mesh и BoundingBox считаем по вершинам в мировом пространстве
    const verts = getWorldVertices(attachment, slot);

    let minX = Infinity,
      minY = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity;

    for (let i = 0; i < verts.length; i += 2) {
      const x = verts[i];
      const y = verts[i + 1];

      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }

    world.x = (minX + maxX) / 2;
    world.y = (minY + maxY) / 2;
    world.width = maxX - minX;
    world.height = maxY - minY;

    // Локальные — очень приближённо (часто не особо нужны)
    local.width = world.width / Math.abs(bone.worldScaleX || 1);
    local.height = world.height / Math.abs(bone.worldScaleY || 1);
    local.x = world.x - bone.worldX;
    local.y = world.y - bone.worldY;
  } else {
    // Не поддерживаемый тип (point, path, clipping и т.д.)
    return null;
  }

  return {local, world};
}

export {getSlotSize, getSpineSize, getSlotBounds};
