import mongoose from 'mongoose';

const itemPedidoSchema = new mongoose.Schema(
    {
        livro: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Livro',
            required: [true, 'O livro do pedido é obrigatório.']
        },
        titulo: {
            type: String,
            required: [true, 'O título do livro é obrigatório.'],
            trim: true
        },
        quantidade: {
            type: Number,
            required: [true, 'A quantidade do pedido é obrigatória.'],
            min: [1, 'A quantidade do pedido deve ser no mínimo 1.'],
            validate: {
                validator: Number.isInteger,
                message: 'A quantidade do pedido deve ser um número inteiro.'
            }

        },
        precoUnitario: {
            type: Number,
            required: [true, 'O preço unitário do livro é obrigatório.'],
            min: [0, 'O preço unitário do livro deve ser no mínimo 0.'],
            validate: {
                validator: Number.isInteger,
                message: 'O preço unitário do livro deve ser um número inteiro.'
            }
        }
    },
    { _id: false }
);

const pedidoSchema = new mongoose.Schema(
    {
        cliente: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'O cliente do pedido é obrigatório.']
        },
        itens: {
            type: [itemPedidoSchema],
            validate: {
                validater: (lista) => lista.length > 0,
                message: 'O pedido deve conter pelo menos um item.'
            }
        },
        status: {
            type: String,
            enum: {
                values: ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'],
                message: 'Status inválido. Os status válidos são: pendente, pago, enviado, entregue, cancelado.'
            },
            default: 'Pendente'
        },
        // Valor em CENTAVOS
        subtotal: {
            type: Number,
            required: [true, 'O subtotal do pedido é obrigatório.'],
            min: [0, 'O subtotal do pedido deve ser no mínimo 0.'],
            validate: {
                validator: Number.isInteger,
                message: 'O subtotal do pedido deve ser um número inteiro.'
            }
        },
        // Valor em CENTAVOS
        total: {
            type: Number,
            required: [true, 'O total do pedido é obrigatório.'],
            min: [0, 'O total do pedido deve ser no mínimo 0.'],
            validate: {
                validator: Number.isInteger,
                message: 'O total do pedido deve ser um número inteiro.'
            }
        }
    },
    {
        timestamps: true
    }
);

const Pedido = mongoose.model('Pedido', pedidoSchema);

export default Pedido;