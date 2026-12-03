# Meshes

Functions for creating and drawing 3D geometry.

## vio_mesh

```php
VioMesh|false vio_mesh(VioContext $context, array $config)
```

Create a mesh from vertex data.

**Config:**

| Key | Type | Required | Description |
|---|---|---|---|
| `vertices` | float[] \| string | Yes | Flat vertex data, or packed float32 ([raw strings](#raw-strings)) |
| `layout` | array | Yes | Vertex attribute layout |
| `indices` | int[] \| string | No | Index buffer data, or packed uint16 / uint32 |
| `index_type` | int | No | Index width, see [Indices](#indices) and [raw strings](#raw-strings) |
| `topology` | int | No | Primitive topology (default: `VIO_TRIANGLES`) |

### Layout Format

**Simple** – auto-assigned locations starting at 0:

```php
"layout" => [VIO_FLOAT3, VIO_FLOAT2, VIO_FLOAT3]
// location 0: vec3 (12 bytes)
// location 1: vec2 (8 bytes)
// location 2: vec3 (12 bytes)
```

**Explicit** – specify locations manually:

```php
"layout" => [
    ["location" => 0, "components" => 3],
    ["location" => 2, "components" => 2],
]
```

### Vertex Format Constants

| Constant | Components | Size |
|---|---|---|
| `VIO_FLOAT1` | 1 float | 4 bytes |
| `VIO_FLOAT2` | 2 floats | 8 bytes |
| `VIO_FLOAT3` | 3 floats | 12 bytes |
| `VIO_FLOAT4` | 4 floats | 16 bytes |
| `VIO_INT1` | 1 int | 4 bytes |
| `VIO_INT2` | 2 ints | 8 bytes |
| `VIO_INT3` | 3 ints | 12 bytes |
| `VIO_INT4` | 4 ints | 16 bytes |

Vertex data is always uploaded as 32-bit floats, and only `VIO_FLOAT1` – `VIO_FLOAT4` set the
component count – in a flat layout any other value (the `VIO_INT*` constants included) counts as
3 floats. `VIO_UINT1` – `VIO_UINT4` are deliberately not PHP constants (there is no integer vertex
path; see [Vertex Formats](/api/constants#vertex-formats)).

### Indices

An `indices` array is stored as uint16 when every index is < 65536 (half the index bandwidth), otherwise as
uint32 – on every backend. `'index_type' => VIO_INDEX_UINT32` forces 32-bit indices.
`'adjacency' => true` builds `VIO_TRIANGLES_ADJACENCY` indices for geometry shaders.

### Raw strings

`vertices` and `indices` can be binary strings instead of arrays. A mesh that is already baked
(a streamed cell, a cache file) then goes to the GPU without building PHP arrays.

- `vertices`: packed little-endian float32 (`pack('g*', ...)`), interleaved as `layout` says. The
  length must hold whole vertices.
- `indices`: packed little-endian uint16 (`pack('v*', ...)`) or uint32 (`pack('V*', ...)`).
  `index_type` declares the width, `VIO_INDEX_UINT16` or `VIO_INDEX_UINT32` (default). The width is
  kept, and every index is checked against the vertex count.
- The two forms can be mixed. A bad length, width or index returns `false` with a warning.

```php
$mesh = vio_mesh($ctx, [
    'vertices'   => pack('g*', -1, -1, 0,  1, -1, 0,  0, 1, 0),
    'indices'    => pack('v*', 0, 1, 2),
    'index_type' => VIO_INDEX_UINT16,
    'layout'     => [VIO_FLOAT3],
]);
```

## vio_mesh_index_bytes

```php
int vio_mesh_index_bytes(VioMesh $mesh)
```

Bytes per index of the mesh's index buffer: `2` (uint16), `4` (uint32), `0` when the mesh is not
indexed.

```php
$small = vio_mesh($ctx, ['vertices' => $v, 'indices' => [0, 1, 2], 'layout' => [VIO_FLOAT3]]);
vio_mesh_index_bytes($small);   // 2

$wide = vio_mesh($ctx, ['vertices' => $v, 'indices' => [0, 1, 2], 'layout' => [VIO_FLOAT3],
                        'index_type' => VIO_INDEX_UINT32]);
vio_mesh_index_bytes($wide);    // 4
```

### Topology Constants

| Constant | Description |
|---|---|
| `VIO_TRIANGLES` | Every 3 vertices form a triangle |
| `VIO_TRIANGLE_STRIP` | Each new vertex forms a triangle with previous two |
| `VIO_TRIANGLE_FAN` | Triangles share the first vertex |
| `VIO_LINES` | Every 2 vertices form a line |
| `VIO_LINE_STRIP` | Connected line segments |
| `VIO_POINTS` | Individual points |
| `VIO_PATCHES` | Tessellation patches (pipelines with tessellation stages) |
| `VIO_LINES_ADJACENCY`, `VIO_LINE_STRIP_ADJACENCY`, `VIO_TRIANGLES_ADJACENCY`, `VIO_TRIANGLE_STRIP_ADJACENCY` | Primitives with adjacency for geometry shaders |

For draws whose arguments come from a GPU buffer, batched submission and recorded bundles see
[Batches, Bundles & Indirect Draws](/api/draw-submission); for mesh / task shaders see
[Mesh Shaders](/api/mesh-shaders).

## vio_draw

```php
void vio_draw(VioContext $context, VioMesh $mesh)
```

Draw a mesh using the currently bound pipeline.

## vio_draw_instanced

```php
void vio_draw_instanced(VioContext $context, VioMesh $mesh, float[] $matrices, int $instanceCount)
```

Draw a mesh multiple times with per-instance model matrices.

- `$matrices` – Flat array of `4x4` matrices (16 floats per instance)
- `$instanceCount` – Number of instances to draw

```php
$matrices = [];
for ($i = 0; $i < 100; $i++) {
    // Identity matrix translated by ($i * 2, 0, 0)
    array_push($matrices,
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        $i * 2, 0, 0, 1
    );
}
vio_draw_instanced($ctx, $mesh, $matrices, 100);
```

## vio_draw_3d

```php
void vio_draw_3d(VioContext $context)
```

Flush/finalize 3D draw calls for the current frame.
