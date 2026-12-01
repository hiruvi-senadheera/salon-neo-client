import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import getPaginationInfo from "@/utils/pageInfoRetrieval";
import z from "zod";
import { isPrivileged } from "@/utils/authentication";
import ProductAddRequestSchema from "@/types/dto/productAddRequest";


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


// add products
export async function POST(request : NextRequest) {

    const havePrivilege = await isPrivileged(request, "products:add")

    if(havePrivilege){

        try{

            const body = await request.json()

            const parsedBody = ProductAddRequestSchema.parse(body)

            const existingProduct = await prisma.product.findUnique(
                {
                    where : {
                        sku : parsedBody.sku
                    }
                }
            )

            if(existingProduct != null){
                return NextResponse.json(
                    {
                        message : "This product already exists"
                    },
                    {
                        status : 409
                    }
                )
            }

            await prisma.product.create({
                data : {
                    sku : parsedBody.sku,
                    name : parsedBody.name,
                    altNames : parsedBody.altNames,
                    description : parsedBody.description,
                    stock : parsedBody.stock,
                    status : parsedBody.status,
                    price : parsedBody.price,
                    compareAt : parsedBody.compareAt,
                    brand : parsedBody.brand,
                    model : parsedBody.model,
                    media : {
                        create : parsedBody.media
                    }
                }
            })
            return NextResponse.json(
                {
                    message : "Product added successfully"
                },
                {
                    status : 201
                }
            )

        

        }catch(error){

            if(error instanceof z.ZodError){
                return NextResponse.json(
                {
                    message : error.issues[0]?.message ?? "Invalid input",
                },
                {
                    status : 400
                }
            )
            }
                    
            return NextResponse.json(
                {
                    message : "Internal server error",
                    error : error
                },
                {
                    status : 500
                }
            )

        }

    }else{

            return NextResponse.json(
                {
                    message : "You don't have the privilege to add products"
                },
                {
                    status : 403
                }
            )

    }
        
    
}

