import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import getPaginationInfo from "@/utils/pageInfoRetrieval";


// retriew product details
export async function GET(request : NextRequest) {

    const params = getPaginationInfo(request)

    const totalProducts = await prisma.product.count()

    const totalPages = Math.ceil(totalProducts/params.pageSize)

    const products = await prisma.product.findMany({
            skip : (params.pageNumber - 1) * params.pageSize,
            take : params.pageSize,
            include : {
                media : true
            }
    })

    return NextResponse.json(
            {
                message: "Products fetched successfully",
                products: products,
                pagination : {
                    pageNumber : params.pageNumber,
                    pageSize : params.pageSize,
                    totalPages : totalPages,
                    totalCount : totalProducts
                }
            },
            {
                status: 200
            }
        );
    
}

