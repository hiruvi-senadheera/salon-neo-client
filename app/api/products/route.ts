import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import getPaginationInfo from "@/utils/pageInfoRetrieval";
import z from "zod";
import { isPrivileged } from "@/utils/authentication";
import ProductAddRequestSchema, { MediaArraySchema } from "@/types/dto/productAddRequest";
import ProductUpdateRequestSchema from "@/types/dto/productUpdateRequest";
import { ProductStatus } from "@/app/generated/prisma/enums";


// retriew product details
export async function GET(request : NextRequest) {

    const params = getPaginationInfo(request)

    // if(params.pageSize > 100){
    //     return NextResponse.json({
    //         message : "Page size cannot be greater than 100"
    //     }, {status:400})
    // }

    const havePrivilege = await isPrivileged(request, "products:read")

    if(havePrivilege){
        //All products except DELETED
        const totalProducts = await prisma.product.count(
            {
                where : {
                    NOT : {
                        status : ProductStatus.DELETED
                    }
                }
            }
        )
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

    }else{
        const totalProducts = await prisma.product.count(
            {
                where : {
                    status : ProductStatus.ACTIVE
                }
            }
        )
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

// edit products
export async function PUT(request : NextRequest) {

    const havePrivilege = await isPrivileged(request, "products:edit")

    if(!havePrivilege){
        return NextResponse.json(
            {
                message : "You don't have the privilege to edit products"
            },
            {
                status : 403
            }
        )

    }

        
    const id = request.nextUrl.searchParams.get("id")

    if(id == null){
        return NextResponse.json(
            {
                message : "Product id is required"
            },
            {
                status : 400
            }
        )
    }

    try{

        const body = await request.json()

        const parsedBody = ProductUpdateRequestSchema.parse(body)

        const existingProduct = await prisma.product.findUnique({
            where : {
                id : id
            }
        })   
        if(existingProduct == null){
            return NextResponse.json(
                {
                    message : "Product not found"
                },
                {
                    status : 404
                }
            )
        }  
        
        if(existingProduct.status == ProductStatus.DELETED){
            return NextResponse.json(
                {
                    message : "Product not found"
                },
                {
                    status : 404
                }
            )
        }  
        
        await prisma.product.update({
            where : {
                id : id
            },
            data : {
                sku : parsedBody.sku || existingProduct.sku,
                name : parsedBody.name || existingProduct.name,
                altNames : parsedBody.altNames || existingProduct.altNames,
                description : parsedBody.description || existingProduct.description,
                stock : parsedBody.stock || existingProduct.stock,
                status : parsedBody.status || existingProduct.status,
                price : parsedBody.price || existingProduct.price,
                compareAt : parsedBody.compareAt || existingProduct.compareAt,
                brand : parsedBody.brand || existingProduct.brand,
                model : parsedBody.model || existingProduct.model
            }
        })

        if(parsedBody.media !=null && parsedBody.media.length > 0){

            const parsedMediaArray = MediaArraySchema.parse(parsedBody.media)

            await prisma.media.deleteMany({
                where : {
                    productId : id
                }
            })
            await prisma.product.update({
                where : {
                    id : id
                },
                data : {
                    media : {
                        create : parsedMediaArray
                    }
                }
            })
        }


        return NextResponse.json(
                {
                    message : "Product updated successfully"
                },
                {
                    status : 200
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
    
}


// delete products
export async function DELETE(request : NextRequest) {

    const havePrivilege = await isPrivileged(request, "products:delete")

    if(!havePrivilege){
        return NextResponse.json(
            {
                message : "You don't have the privilege to delete products"
            },
            {
                status : 403
            }
        )

    }

        
    const id = request.nextUrl.searchParams.get("id")

    if(id == null){
        return NextResponse.json(
            {
                message : "Product id is required"
            },
            {
                status : 400
            }
        )
    }

    try{

        const existingProduct = await prisma.product.findUnique({
            where : {
                id : id
            }
        })   
        if(existingProduct == null){
            return NextResponse.json(
                {
                    message : "Product not found"
                },
                {
                    status : 404
                }
            )
        }  
        
        await prisma.product.update({
            where : {
                id : id
            },
            data : {
                status : ProductStatus.DELETED
            }
        })


        return NextResponse.json(
                {
                    message : "Product deleted successfully"
                },
                {
                    status : 200
                }
            )
    

    }catch(error){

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

    
}

