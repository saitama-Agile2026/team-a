import { NextResponse } from "next/server";

export type ErrorBody = {
  error: string;
  fieldErrors?: Record<string, string>;
};

export function errorResponse(status: number, body: ErrorBody) {
  return NextResponse.json(body, { status });
}
