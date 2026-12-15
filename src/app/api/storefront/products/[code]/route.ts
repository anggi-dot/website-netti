import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, fetchStorefrontProduct } from "@/lib/bos-client";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  if (!code || code.trim().length === 0) {
    return NextResponse.json(
      { code: "INVALID_PARAM", message: "Kode produk wajib diisi." },
      { status: 400 },
    );
  }

  try {
    const data = await fetchStorefrontProduct(code.trim());
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { code: "UNREACHABLE", message: "Gagal memuat detail produk." },
      { status: 503 },
    );
  }
}
